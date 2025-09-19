// Mock data and handlers for mobile app testing
// Only used when USE_MOBILE_MOCKS is true

export interface MockUser {
  email: string;
  invited: boolean;
  profile: {
    id: string;
    name: string;
    city: string;
    phone?: string;
    idDocumentUploaded: boolean;
    registrationCompleted: boolean;
    phoneVerified: boolean;
  };
  invitation?: {
    id: string;
    eventId: string;
    eventName: string;
    status: 'pending' | 'accepted' | 'declined';
    createdAt: string;
    updatedAt: string;
  };
  messages: Array<{
    id: string;
    subject: string;
    body: string;
    createdAt: string;
    read: boolean;
    attachments: Array<{
      id: string;
      name: string;
      url: string;
    }>;
  }>;
  schedule: {
    eventId: string;
    eventName: string;
    sessions: Array<{
      id: string;
      title: string;
      description: string;
      startTime: string;
      endTime: string;
      location: string;
      day: number;
    }>;
  };
}

// In-memory store with test users
const mockUsers: Record<string, MockUser> = {
  'invited@enout.local': {
    email: 'invited@enout.local',
    invited: true,
    profile: {
      id: 'user-1',
      name: 'John Doe',
      city: 'San Francisco',
      phone: undefined,
      idDocumentUploaded: false,
      registrationCompleted: false,
      phoneVerified: false,
    },
    invitation: {
      id: 'inv-1',
      eventId: 'event-1',
      eventName: 'Phuket Offsite',
      status: 'pending',
      createdAt: '2024-01-15T10:00:00Z',
      updatedAt: '2024-01-15T10:00:00Z',
    },
    messages: [
      {
        id: 'msg-1',
        subject: 'Welcome to Phuket Offsite!',
        body: 'We\'re excited to have you join us for the Phuket Offsite. Please complete your registration and upload your ID document.',
        createdAt: '2024-01-15T10:00:00Z',
        read: false,
        attachments: [
          {
            id: 'att-1',
            name: 'Welcome Packet.pdf',
            url: 'https://example.com/welcome-packet.pdf',
          },
        ],
      },
      {
        id: 'msg-2',
        subject: 'Event Schedule Update',
        body: 'The schedule has been updated. Please check the latest version in the app.',
        createdAt: '2024-01-16T14:30:00Z',
        read: false,
        attachments: [],
      },
      {
        id: 'msg-3',
        subject: 'Transportation Details',
        body: 'Your transportation to the venue has been confirmed. Please arrive 15 minutes early.',
        createdAt: '2024-01-17T09:15:00Z',
        read: true,
        attachments: [
          {
            id: 'att-2',
            name: 'Transportation Details.pdf',
            url: 'https://example.com/transport.pdf',
          },
        ],
      },
    ],
    schedule: {
      eventId: 'event-1',
      eventName: 'Phuket Offsite',
      sessions: [
        {
          id: 'session-1',
          title: 'Welcome & Team Building',
          description: 'Kick off the offsite with team building activities and introductions.',
          startTime: '2024-01-20T09:00:00Z',
          endTime: '2024-01-20T12:00:00Z',
          location: 'Main Conference Room',
          day: 1,
        },
        {
          id: 'session-2',
          title: 'Product Strategy Session',
          description: 'Deep dive into our product roadmap and strategic initiatives.',
          startTime: '2024-01-20T14:00:00Z',
          endTime: '2024-01-20T17:00:00Z',
          location: 'Main Conference Room',
          day: 1,
        },
        {
          id: 'session-3',
          title: 'Workshop: Design Thinking',
          description: 'Hands-on workshop on design thinking methodologies.',
          startTime: '2024-01-21T10:00:00Z',
          endTime: '2024-01-21T16:00:00Z',
          location: 'Workshop Room A',
          day: 2,
        },
        {
          id: 'session-4',
          title: 'Team Retrospective',
          description: 'Reflect on the past quarter and plan for the future.',
          startTime: '2024-01-22T09:00:00Z',
          endTime: '2024-01-22T12:00:00Z',
          location: 'Main Conference Room',
          day: 3,
        },
      ],
    },
  },
};

// Mock API handlers
export const mockHandlers = {
  // Auth endpoints
  async requestEmailOtp(email: string): Promise<{ success: boolean; message?: string }> {
    console.log(`[MOCK] Requesting email OTP for: ${email}`);
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    return { success: true, message: 'OTP sent successfully' };
  },

  async verifyEmailOtp(email: string, code: string): Promise<{
    accessToken: string;
    refreshToken: string;
    user: { id: string; email: string; role: string };
    invited: boolean;
  }> {
    console.log(`[MOCK] Verifying email OTP for: ${email}, code: ${code}`);
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const user = mockUsers[email];
    const invited = user?.invited || false;
    
    return {
      accessToken: `mock-access-token-${Date.now()}`,
      refreshToken: `mock-refresh-token-${Date.now()}`,
      user: {
        id: user?.profile.id || 'mock-user-id',
        email,
        role: 'attendee',
      },
      invited,
    };
  },

  async requestPhoneOtp(phone: string): Promise<{ success: boolean; message?: string }> {
    console.log(`[MOCK] Requesting phone OTP for: ${phone}`);
    await new Promise(resolve => setTimeout(resolve, 1000));
    return { success: true, message: 'OTP sent successfully' };
  },

  async verifyPhoneOtp(phone: string, code: string): Promise<{ success: boolean; message?: string }> {
    console.log(`[MOCK] Verifying phone OTP for: ${phone}, code: ${code}`);
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Accept any code for testing
    if (code === '12345' || code === '123456') {
      return { success: true, message: 'Phone verified successfully' };
    }
    
    return { success: false, message: 'Invalid OTP code' };
  },

  // Messages endpoints
  async getMessages(): Promise<Array<{
    id: string;
    subject: string;
    body: string;
    createdAt: string;
    read: boolean;
    attachments: Array<{
      id: string;
      name: string;
      url: string;
    }>;
  }>> {
    console.log('[MOCK] Getting messages');
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Return messages for the current user (assuming invited@enout.local for now)
    const user = mockUsers['invited@enout.local'];
    return user?.messages || [];
  },

  async ackMessage(id: string): Promise<{ success: boolean }> {
    console.log(`[MOCK] Acknowledging message: ${id}`);
    await new Promise(resolve => setTimeout(resolve, 300));
    
    // Mark message as read
    const user = mockUsers['invited@enout.local'];
    if (user) {
      const message = user.messages.find(m => m.id === id);
      if (message) {
        message.read = true;
      }
    }
    
    return { success: true };
  },

  // Schedule endpoints
  async getSchedule(eventId?: string): Promise<{
    eventId: string;
    eventName: string;
    sessions: Array<{
      id: string;
      title: string;
      description: string;
      startTime: string;
      endTime: string;
      location: string;
      day: number;
    }>;
  }> {
    console.log(`[MOCK] Getting schedule for event: ${eventId}`);
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const user = mockUsers['invited@enout.local'];
    return user?.schedule || {
      eventId: 'event-1',
      eventName: 'Phuket Offsite',
      sessions: [],
    };
  },

  // Profile endpoints
  async patchProfile(payload: {
    name?: string;
    city?: string;
    phone?: string;
  }): Promise<{ success: boolean; profile: any }> {
    console.log(`[MOCK] Updating profile:`, payload);
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const user = mockUsers['invited@enout.local'];
    if (user) {
      if (payload.name) user.profile.name = payload.name;
      if (payload.city) user.profile.city = payload.city;
      if (payload.phone) user.profile.phone = payload.phone;
    }
    
    return {
      success: true,
      profile: user?.profile || {},
    };
  },

  async uploadIdDoc(uri: string): Promise<{ success: boolean; documentId: string }> {
    console.log(`[MOCK] Uploading ID document: ${uri}`);
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const user = mockUsers['invited@enout.local'];
    if (user) {
      user.profile.idDocumentUploaded = true;
    }
    
    return {
      success: true,
      documentId: `doc-${Date.now()}`,
    };
  },

  // Task completion helpers
  async markRegistrationCompleted(): Promise<{ success: boolean }> {
    console.log('[MOCK] Marking registration as completed');
    const user = mockUsers['invited@enout.local'];
    if (user) {
      user.profile.registrationCompleted = true;
    }
    return { success: true };
  },

  async markIdUploadCompleted(): Promise<{ success: boolean }> {
    console.log('[MOCK] Marking ID upload as completed');
    const user = mockUsers['invited@enout.local'];
    if (user) {
      user.profile.idDocumentUploaded = true;
    }
    return { success: true };
  },

  async markPhoneVerified(): Promise<{ success: boolean }> {
    console.log('[MOCK] Marking phone as verified');
    const user = mockUsers['invited@enout.local'];
    if (user) {
      user.profile.phoneVerified = true;
    }
    return { success: true };
  },

  // Get current user state
  getCurrentUser(): MockUser | null {
    return mockUsers['invited@enout.local'] || null;
  },

  // Reset user state for testing
  resetUserState(): void {
    const user = mockUsers['invited@enout.local'];
    if (user) {
      user.profile.idDocumentUploaded = false;
      user.profile.registrationCompleted = false;
      user.profile.phoneVerified = false;
      user.profile.phone = undefined;
      // Reset message read status
      user.messages.forEach(msg => msg.read = false);
    }
  },
};

export default mockHandlers;

