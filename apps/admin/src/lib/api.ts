import { getAccessToken, logout } from './auth';

const baseURL = process.env.NEXT_PUBLIC_API_URL;
const USE_MOCK_DATA = !baseURL; // Use mock data when no API URL is set

// Mock data for development
const mockEvents = [
  {
    id: 'event-1',
    name: 'Annual Tech Conference 2024',
    description: 'A comprehensive technology conference covering AI, Web3, and Cloud Computing',
    startDate: '2024-03-15T09:00:00Z',
    endDate: '2024-03-17T18:00:00Z',
    timezone: 'America/New_York',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
  {
    id: 'event-2', 
    name: 'Product Launch Summit',
    description: 'Launching our next generation products with stakeholder presentations',
    startDate: '2024-04-20T10:00:00Z',
    endDate: '2024-04-22T17:00:00Z',
    timezone: 'America/Los_Angeles',
    createdAt: '2024-01-02T00:00:00Z',
    updatedAt: '2024-01-02T00:00:00Z',
  },
];

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  // Return mock data when no API URL is configured
  if (USE_MOCK_DATA) {
    console.log('Using mock data for:', path);
    await new Promise(resolve => setTimeout(resolve, 500)); // Simulate network delay
    
    // Handle mock endpoints
    if (path === '/events') {
      return mockEvents as any;
    }
    
    // Default mock response
    return {} as T;
  }

  const token = getAccessToken();
  const res = await fetch(`${baseURL}${path}`, {
    ...init,
    headers: {
      'Content-Type': init.body instanceof FormData ? undefined : 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers || {}),
    } as any,
  });
  if (res.status === 401) {
    logout();
    throw new Error('Unauthorized');
  }
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  const ct = res.headers.get('content-type') || '';
  return ct.includes('application/json') ? res.json() : (await res.text() as any);
}

export const api = {
  // Auth (reuse attendee OTP endpoints, but only allow if user has ADMIN/HR role server-side)
  requestOtp: (email: string) => request<{ok:true}>('/auth/request-otp', { method: 'POST', body: JSON.stringify({ email }) }),
  verifyOtp: (email: string, code: string) =>
    request<{ accessToken: string; refreshToken?: string; user: any }>('/auth/verify-otp', {
      method: 'POST', body: JSON.stringify({ email, code }),
    }),

  // Admin: Schedule
  events: {
    list: () => request<import('./types').Event[]>('/events'), // Public endpoint for reading
    get: (id: string) => request<import('./types').Event>(`/events/${id}`), // Public endpoint for reading
    create: (data: any) => request('/admin/events', { method: 'POST', body: JSON.stringify(data) }), // Admin endpoint for creating
    update: (id: string, data: any) => request(`/admin/events/${id}`, { method: 'PUT', body: JSON.stringify(data) }), // Admin endpoint for updating
    remove: (id: string) => request(`/admin/events/${id}`, { method: 'DELETE' }), // Admin endpoint for deleting
  },

  // Admin: Guests
  guests: {
    list: () => request<import('./types').Attendee[]>('/admin/guests'),
    invite: (ids: string[]) => request('/admin/guests/invite', { method: 'POST', body: JSON.stringify({ ids }) }),
    bulkUpsert: (rows: any[]) => request('/admin/guests/bulk', { method: 'POST', body: JSON.stringify({ rows }) }),
    exportCsv: () => request<string>('/admin/guests/export?format=csv'),
  },

  // Admin: Rooming
  rooming: {
    // Event-based room management
    listRoomsForEvent: (eventId: string, query?: import('./types').PaginationQuery) => {
      const params = new URLSearchParams();
      if (query?.page) params.set('page', query.page.toString());
      if (query?.limit) params.set('limit', query.limit.toString());
      if (query?.search) params.set('search', query.search);
      const queryString = params.toString();
      return request<import('./types').PaginatedRoomsResponse>(`/admin/rooming/events/${eventId}/rooms${queryString ? `?${queryString}` : ''}`);
    },
    createRoom: (eventId: string, data: import('./types').CreateRoomData) => 
      request<{ room: import('./types').Room }>(`/admin/rooming/events/${eventId}/rooms`, { method: 'POST', body: JSON.stringify(data) }),
    updateRoom: (roomId: string, data: import('./types').UpdateRoomData) => 
      request<{ room: import('./types').Room }>(`/admin/rooming/rooms/${roomId}`, { method: 'PATCH', body: JSON.stringify(data) }),
    deleteRoom: (roomId: string) => 
      request(`/admin/rooming/rooms/${roomId}`, { method: 'DELETE' }),
    getRoomDetail: (roomId: string, query?: import('./types').PaginationQuery) => {
      const params = new URLSearchParams();
      if (query?.page) params.set('page', query.page.toString());
      if (query?.limit) params.set('limit', query.limit.toString());
      if (query?.search) params.set('search', query.search);
      const queryString = params.toString();
      return request(`/admin/rooming/rooms/${roomId}${queryString ? `?${queryString}` : ''}`);
    },
    
    // Attendee management
    listUnassignedAttendees: (eventId: string, query?: import('./types').PaginationQuery) => {
      const params = new URLSearchParams();
      if (query?.page) params.set('page', query.page.toString());
      if (query?.limit) params.set('limit', query.limit.toString());
      if (query?.search) params.set('search', query.search);
      const queryString = params.toString();
      return request<import('./types').PaginatedAttendeesResponse>(`/admin/rooming/events/${eventId}/attendees/unassigned${queryString ? `?${queryString}` : ''}`);
    },
    
    // Assignment management
    assignAttendees: (roomId: string, attendeeIds: string[]) =>
      request(`/admin/rooming/assignments/bulk`, { method: 'POST', body: JSON.stringify({ roomId, attendeeIds }) }),
    unassignAttendees: (attendeeIds: string[]) =>
      request(`/admin/rooming/assignments/bulk`, { method: 'DELETE', body: JSON.stringify({ attendeeIds }) }),
    unassignAttendee: (attendeeId: string) =>
      request(`/admin/rooming/assignments/${attendeeId}`, { method: 'DELETE' }),
  },

  // Admin: Broadcast
  broadcast: {
    drafts: () => request<import('./types').Broadcast[]>('/admin/broadcast/drafts'),
    sent: () => request<import('./types').Broadcast[]>('/admin/broadcast/sent'),
    create: (data: any) => request('/admin/broadcast', { method: 'POST', body: JSON.stringify(data) }),
    presign: (filename: string, contentType: string) =>
      request<import('./types').PresignResponse>('/admin/uploads/presign', { method: 'POST', body: JSON.stringify({ filename, contentType }) }),
  },

  // Admin: Calendar
  calendar: {
    list: (eventId: string) => request<import('./types').CalendarItem[]>(`/admin/events/${eventId}/sessions`),
    create: (eventId: string, data: Partial<import('./types').CalendarItem>) =>
      request<import('./types').CalendarItem>(`/admin/events/${eventId}/sessions`, { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<import('./types').CalendarItem>) =>
      request<import('./types').CalendarItem>(`/admin/sessions/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    remove: (id: string) => request(`/admin/sessions/${id}`, { method: 'DELETE' }),
  },
};
