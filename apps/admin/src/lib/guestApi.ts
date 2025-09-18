import { Guest, CreateGuestData, UpdateGuestData, GuestStats, GuestStatus, GuestRSVP } from './guestTypes';

const baseURL = process.env.NEXT_PUBLIC_API_URL;
const useRealAPI = !!baseURL;

// Mock data for offline development
const mockGuests: Guest[] = [
  {
    id: '1',
    name: 'John Doe',
    email: 'john@example.com',
    company: 'Acme Corp',
    role: 'CEO',
    status: 'registered',
    rsvp: 'yes',
    tags: ['VIP', 'Speaker'],
    notes: 'Important guest - keynote speaker',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: '2',
    name: 'Jane Smith',
    email: 'jane@example.com',
    company: 'Tech Inc',
    role: 'CTO',
    status: 'invited',
    rsvp: 'pending',
    tags: ['Speaker'],
    notes: '',
    createdAt: new Date(Date.now() - 172800000).toISOString(),
    updatedAt: new Date(Date.now() - 172800000).toISOString(),
  },
  {
    id: '3',
    name: 'Bob Johnson',
    email: 'bob@startup.com',
    company: 'StartupXYZ',
    role: 'Founder',
    status: 'checked_in',
    rsvp: 'yes',
    tags: ['VIP', 'Investor'],
    notes: 'Early bird attendee',
    createdAt: new Date(Date.now() - 259200000).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: '4',
    name: 'Alice Brown',
    email: 'alice@consulting.com',
    company: 'Brown Consulting',
    role: 'Senior Consultant',
    status: 'declined',
    rsvp: 'no',
    tags: ['Consultant'],
    notes: 'Cannot attend due to scheduling conflict',
    createdAt: new Date(Date.now() - 345600000).toISOString(),
    updatedAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: '5',
    name: 'Charlie Wilson',
    email: 'charlie@enterprise.com',
    company: 'Enterprise Solutions',
    role: 'VP Engineering',
    status: 'pending',
    rsvp: 'maybe',
    tags: ['Enterprise'],
    notes: 'Waiting for approval from management',
    createdAt: new Date(Date.now() - 432000000).toISOString(),
    updatedAt: new Date(Date.now() - 432000000).toISOString(),
  },
];

// In-memory storage for mock data (simulates database)
let mockData = [...mockGuests];
let nextId = 6;

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!useRealAPI) {
    throw new Error('Real API not available - using mock data');
  }

  const token = localStorage.getItem('enout_admin_access_token');
  
  const res = await fetch(`${baseURL}${path}`, {
    ...init,
    headers: {
      'Content-Type': init.body instanceof FormData ? undefined : 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers || {}),
    } as any,
  });

  if (res.status === 401) {
    localStorage.removeItem('enout_admin_access_token');
    localStorage.removeItem('enout_admin_user');
    window.location.href = '/login';
    throw new Error('Unauthorized');
  }

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }

  const ct = res.headers.get('content-type') || '';
  return ct.includes('application/json') ? res.json() : (await res.text() as any);
}

// Mock API functions
function mockListGuests(eventId: string, params?: {
  search?: string;
  status?: GuestStatus;
  tag?: string;
  rsvp?: GuestRSVP;
  page?: number;
  pageSize?: number;
}): Promise<Guest[]> {
  return new Promise((resolve) => {
    setTimeout(() => {
      let filtered = [...mockData];

      // Apply filters
      if (params?.search) {
        const search = params.search.toLowerCase();
        filtered = filtered.filter(g => 
          g.name.toLowerCase().includes(search) ||
          g.email.toLowerCase().includes(search) ||
          g.company?.toLowerCase().includes(search)
        );
      }

      if (params?.status) {
        filtered = filtered.filter(g => g.status === params.status);
      }

      if (params?.tag) {
        filtered = filtered.filter(g => g.tags?.includes(params.tag!));
      }

      if (params?.rsvp) {
        filtered = filtered.filter(g => g.rsvp === params.rsvp);
      }

      // Apply pagination
      const page = params?.page || 0;
      const pageSize = params?.pageSize || 25;
      const start = page * pageSize;
      const end = start + pageSize;

      resolve(filtered.slice(start, end));
    }, 300); // Simulate network delay
  });
}

function mockCreateGuest(eventId: string, data: Partial<Guest>): Promise<Guest> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const newGuest: Guest = {
        id: nextId.toString(),
        name: data.name || '',
        email: data.email || '',
        company: data.company,
        role: data.role,
        status: data.status || 'pending',
        rsvp: data.rsvp || 'pending',
        tags: data.tags || [],
        notes: data.notes,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      
      mockData.push(newGuest);
      nextId++;
      resolve(newGuest);
    }, 200);
  });
}

function mockUpdateGuest(eventId: string, guestId: string, data: Partial<Guest>): Promise<Guest> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const index = mockData.findIndex(g => g.id === guestId);
      if (index === -1) {
        reject(new Error('Guest not found'));
        return;
      }

      mockData[index] = {
        ...mockData[index],
        ...data,
        updatedAt: new Date().toISOString(),
      };

      resolve(mockData[index]);
    }, 200);
  });
}

function mockDeleteGuests(eventId: string, ids: string[]): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(() => {
      mockData = mockData.filter(g => !ids.includes(g.id));
      resolve();
    }, 200);
  });
}

function mockSendInvite(eventId: string, ids: string[]): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(() => {
      // Simulate sending invites
      ids.forEach(id => {
        const guest = mockData.find(g => g.id === id);
        if (guest) {
          guest.status = 'invited';
          guest.updatedAt = new Date().toISOString();
        }
      });
      resolve();
    }, 500);
  });
}

function mockResendInvite(eventId: string, ids: string[]): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(() => {
      // Simulate resending invites
      ids.forEach(id => {
        const guest = mockData.find(g => g.id === id);
        if (guest) {
          guest.updatedAt = new Date().toISOString();
        }
      });
      resolve();
    }, 500);
  });
}

function mockGetStats(eventId: string): Promise<GuestStats> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const total = mockData.length;
      const invited = mockData.filter(g => g.status === 'invited').length;
      const registered = mockData.filter(g => g.status === 'registered').length;
      const checkedIn = mockData.filter(g => g.status === 'checked_in').length;
      const declined = mockData.filter(g => g.status === 'declined').length;

      resolve({ total, invited, registered, checkedIn, declined });
    }, 100);
  });
}

// Main API functions with real API + mock fallback
export async function listGuests(
  eventId: string, 
  params?: {
    search?: string;
    status?: GuestStatus;
    tag?: string;
    rsvp?: GuestRSVP;
    page?: number;
    pageSize?: number;
  }
): Promise<Guest[]> {
  if (useRealAPI) {
    try {
      const queryParams = new URLSearchParams();
      if (params?.search) queryParams.set('search', params.search);
      if (params?.status) queryParams.set('status', params.status);
      if (params?.tag) queryParams.set('tag', params.tag);
      if (params?.rsvp) queryParams.set('rsvp', params.rsvp);
      if (params?.page) queryParams.set('page', params.page.toString());
      if (params?.pageSize) queryParams.set('pageSize', params.pageSize.toString());

      const query = queryParams.toString();
      const path = `/admin/events/${eventId}/attendees${query ? `?${query}` : ''}`;
      return await request<Guest[]>(path);
    } catch (error) {
      console.warn('Real API failed, falling back to mock data:', error);
      return mockListGuests(eventId, params);
    }
  }
  
  return mockListGuests(eventId, params);
}

export async function createGuest(eventId: string, data: Partial<Guest>): Promise<Guest> {
  if (useRealAPI) {
    try {
      return await request<Guest>(`/admin/events/${eventId}/attendees`, {
        method: 'POST',
        body: JSON.stringify(data),
      });
    } catch (error) {
      console.warn('Real API failed, falling back to mock data:', error);
      return mockCreateGuest(eventId, data);
    }
  }
  
  return mockCreateGuest(eventId, data);
}

export async function updateGuest(eventId: string, guestId: string, data: Partial<Guest>): Promise<Guest> {
  if (useRealAPI) {
    try {
      return await request<Guest>(`/admin/events/${eventId}/attendees/${guestId}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      });
    } catch (error) {
      console.warn('Real API failed, falling back to mock data:', error);
      return mockUpdateGuest(eventId, guestId, data);
    }
  }
  
  return mockUpdateGuest(eventId, guestId, data);
}

export async function deleteGuests(eventId: string, ids: string[]): Promise<void> {
  if (useRealAPI) {
    try {
      // Try batch delete first
      await request(`/admin/events/${eventId}/attendees/batch`, {
        method: 'DELETE',
        body: JSON.stringify({ ids }),
      });
      return;
    } catch (error) {
      // Fall back to individual deletes
      try {
        await Promise.all(ids.map(id => 
          request(`/admin/events/${eventId}/attendees/${id}`, {
            method: 'DELETE',
          })
        ));
        return;
      } catch (individualError) {
        console.warn('Real API failed, falling back to mock data:', individualError);
        return mockDeleteGuests(eventId, ids);
      }
    }
  }
  
  return mockDeleteGuests(eventId, ids);
}

export async function sendInvite(eventId: string, ids: string[]): Promise<void> {
  if (useRealAPI) {
    try {
      // Send invites via OTP/invite endpoint
      await Promise.all(ids.map(async (id) => {
        const guest = await request<Guest>(`/admin/events/${eventId}/attendees/${id}`);
        await request('/auth/request-otp', {
          method: 'POST',
          body: JSON.stringify({ email: guest.email }),
        });
      }));
      return;
    } catch (error) {
      console.warn('Real API failed, falling back to mock data:', error);
      return mockSendInvite(eventId, ids);
    }
  }
  
  return mockSendInvite(eventId, ids);
}

export async function resendInvite(eventId: string, ids: string[]): Promise<void> {
  if (useRealAPI) {
    try {
      // Resend invites via OTP/invite endpoint
      await Promise.all(ids.map(async (id) => {
        const guest = await request<Guest>(`/admin/events/${eventId}/attendees/${id}`);
        await request('/auth/request-otp', {
          method: 'POST',
          body: JSON.stringify({ email: guest.email }),
        });
      }));
      return;
    } catch (error) {
      console.warn('Real API failed, falling back to mock data:', error);
      return mockResendInvite(eventId, ids);
    }
  }
  
  return mockResendInvite(eventId, ids);
}

export async function getGuestStats(eventId: string): Promise<GuestStats> {
  if (useRealAPI) {
    try {
      return await request<GuestStats>(`/admin/events/${eventId}/attendees/stats`);
    } catch (error) {
      console.warn('Real API failed, falling back to mock data:', error);
      return mockGetStats(eventId);
    }
  }
  
  return mockGetStats(eventId);
}

// Legacy API object for backward compatibility
export const guestApi = {
  list: listGuests,
  stats: getGuestStats,
  create: createGuest,
  update: updateGuest,
  delete: (eventId: string, guestId: string) => deleteGuests(eventId, [guestId]),
  bulkCreate: async (eventId: string, guests: CreateGuestData[]) => {
    const results = await Promise.all(guests.map(guest => createGuest(eventId, guest)));
    return results;
  },
  invite: sendInvite,
  resendInvites: resendInvite,
  checkIn: async (eventId: string, guestId: string, checkedIn: boolean) => {
    return updateGuest(eventId, guestId, { 
      status: checkedIn ? 'checked_in' : 'registered' 
    });
  },
  exportCSV: async (eventId: string, guestIds?: string[]) => {
    const guests = await listGuests(eventId);
    const filteredGuests = guestIds ? guests.filter(g => guestIds.includes(g.id)) : guests;
    
    const headers = ['Name', 'Email', 'Company', 'Role', 'Status', 'RSVP', 'Tags', 'Notes'];
    const rows = filteredGuests.map(guest => [
      guest.name,
      guest.email,
      guest.company || '',
      guest.role || '',
      guest.status,
      guest.rsvp || '',
      guest.tags?.join('; ') || '',
      guest.notes || '',
    ]);
    
    const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    return csvContent;
  },
};
