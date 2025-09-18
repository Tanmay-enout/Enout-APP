import { SessionData } from '../components/schedule/QuickAddModal';

// Mock session data - replace with real API calls
const mockSessions = [
  {
    id: '1',
    title: 'Monday Wake-Up Hour',
    start: '2025-09-15T08:00:00',
    end: '2025-09-15T09:00:00',
    color: '#3B82F6',
    extendedProps: {
      location: 'Main Hall',
      description: 'Morning welcome session'
    }
  },
  {
    id: '2',
    title: 'Health Benefits Walkthrough',
    start: '2025-09-15T10:00:00',
    end: '2025-09-15T11:00:00',
    color: '#8B5CF6',
    extendedProps: {
      location: 'Conference Room A',
      description: 'Overview of health benefits package'
    }
  },
  {
    id: '3',
    title: 'Happy Hour',
    start: '2025-09-15T16:00:00',
    end: '2025-09-15T17:00:00',
    color: '#EF4444',
    extendedProps: {
      location: 'Lounge',
      description: 'Networking and drinks'
    }
  }
];

// Session API functions
export async function getSessions(eventId: string): Promise<any[]> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  
  if (baseUrl) {
    try {
      const response = await fetch(`${baseUrl}/events/${eventId}/sessions`);
      if (!response.ok) {
        throw new Error(`Failed to fetch sessions: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      console.warn('API unavailable, using mock data:', error);
      return mockSessions;
    }
  }
  
  return mockSessions;
}

export async function createSession(eventId: string, sessionData: SessionData): Promise<any> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  
  if (baseUrl) {
    try {
      const response = await fetch(`${baseUrl}/events/${eventId}/sessions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: sessionData.title,
          description: sessionData.description,
          location: sessionData.location,
          start: sessionData.start,
          end: sessionData.end
        })
      });
      
      if (!response.ok) {
        throw new Error(`Failed to create session: ${response.statusText}`);
      }
      
      return await response.json();
    } catch (error) {
      console.warn('API unavailable, using mock data:', error);
      // Return mock session data
      return {
        id: Date.now().toString(),
        title: sessionData.title,
        start: sessionData.start,
        end: sessionData.end,
        color: '#6B7280',
        extendedProps: {
          location: sessionData.location,
          description: sessionData.description
        }
      };
    }
  }
  
  // Return mock session data
  return {
    id: Date.now().toString(),
    title: sessionData.title,
    start: sessionData.start,
    end: sessionData.end,
    color: '#6B7280',
    extendedProps: {
      location: sessionData.location,
      description: sessionData.description
    }
  };
}

export async function updateSession(eventId: string, sessionId: string, sessionData: Partial<SessionData>): Promise<any> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  
  if (baseUrl) {
    try {
      const response = await fetch(`${baseUrl}/events/${eventId}/sessions/${sessionId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(sessionData)
      });
      
      if (!response.ok) {
        throw new Error(`Failed to update session: ${response.statusText}`);
      }
      
      return await response.json();
    } catch (error) {
      console.warn('API unavailable, using mock data:', error);
      return { id: sessionId, ...sessionData };
    }
  }
  
  return { id: sessionId, ...sessionData };
}

export async function deleteSession(eventId: string, sessionId: string): Promise<void> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  
  if (baseUrl) {
    try {
      const response = await fetch(`${baseUrl}/events/${eventId}/sessions/${sessionId}`, {
        method: 'DELETE'
      });
      
      if (!response.ok) {
        throw new Error(`Failed to delete session: ${response.statusText}`);
      }
    } catch (error) {
      console.warn('API unavailable, using mock data:', error);
    }
  }
}
