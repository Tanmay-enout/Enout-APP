import { USE_MOBILE_MOCKS } from '../config/flags';

// Types for mock data
export interface MockUser {
  email: string;
  phone?: string;
  isInvited: boolean;
  profile: {
    firstName: string;
    lastName: string;
    city: string;
    avatar?: string;
  };
  tasks: {
    idUpload: 'pending' | 'completed';
    registrationForm: 'pending' | 'completed';
    phoneVerification: 'pending' | 'completed';
  };
  messages: Array<{
    id: string;
    subject: string;
    body: string;
    sender: string;
    isRead: boolean;
    hasAttachment: boolean;
    createdAt: string;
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
    phone: '+91 99999 99999',
    isInvited: true,
    profile: {
      firstName: 'John',
      lastName: 'Doe',
      city: 'Mumbai',
      avatar: undefined,
    },
    tasks: {
      idUpload: 'pending',
      registrationForm: 'pending',
      phoneVerification: 'pending',
    },
    messages: [
      {
        id: 'msg-1',
        subject: 'Welcome to Phuket Offsite!',
        body: 'We\'re excited to have you join us for the Phuket Offsite. Please complete your registration and upload your ID documents.',
        sender: 'Event Team',
        isRead: false,
        hasAttachment: true,
        createdAt: '2024-01-15T10:00:00Z',
      },
      {
        id: 'msg-2',
        subject: 'Schedule Update',
        body: 'The welcome dinner has been moved to 7 PM. Please check the updated schedule.',
        sender: 'Event Coordinator',
        isRead: false,
        hasAttachment: false,
        createdAt: '2024-01-16T14:30:00Z',
      },
      {
        id: 'msg-3',
        subject: 'Transportation Details',
        body: 'Your airport pickup is scheduled for 2 PM. Driver will contact you 30 minutes before arrival.',
        sender: 'Logistics Team',
        isRead: true,
        hasAttachment: true,
        createdAt: '2024-01-14T16:00:00Z',
      },
    ],
    schedule: {
      eventId: 'phuket-offsite-2024',
      eventName: 'Phuket Offsite',
      sessions: [
        {
          id: 'session-1',
          title: 'Welcome & Team Building',
          description: 'Kick off the offsite with team introductions and icebreaker activities.',
          startTime: '2024-01-20T09:00:00Z',
          endTime: '2024-01-20T12:00:00Z',
          location: 'Main Conference Room',
          day: 1,
        },
        {
          id: 'session-2',
          title: 'Product Roadmap Review',
          description: 'Deep dive into our product roadmap and strategic initiatives.',
          startTime: '2024-01-20T14:00:00Z',
          endTime: '2024-01-20T17:00:00Z',
          location: 'Main Conference Room',
          day: 1,
        },
        {
          id: 'session-3',
          title: 'Welcome Dinner',
          description: 'Casual dinner to get to know the team better.',
          startTime: '2024-01-20T19:00:00Z',
          endTime: '2024-01-20T22:00:00Z',
          location: 'Beach Restaurant',
          day: 1,
        },
        {
          id: 'session-4',
          title: 'Workshop: Design Thinking',
          description: 'Hands-on workshop to learn and apply design thinking principles.',
          startTime: '2024-01-21T09:00:00Z',
          endTime: '2024-01-21T12:00:00Z',
          location: 'Workshop Room A',
          day: 2,
        },
        {
          id: 'session-5',
          title: 'Team Retrospective',
          description: 'Reflect on the past quarter and plan for the future.',
          startTime: '2024-01-21T14:00:00Z',
          endTime: '2024-01-21T17:00:00Z',
          location: 'Main Conference Room',
          day: 2,
        },
        {
          id: 'session-6',
          title: 'Beach Activities',
          description: 'Relax and enjoy beach activities with the team.',
          startTime: '2024-01-22T10:00:00Z',
          endTime: '2024-01-22T16:00:00Z',
          location: 'Beach Resort',
          day: 3,
        },
      ],
    },
  },
};

// Mock delay to simulate network requests
const mockDelay = (ms: number = 500) => new Promise(resolve => setTimeout(resolve, ms));

// Mock API functions
export const mobileMocks = {
  /**
   * Request OTP for email verification
   */
  async requestEmailOtp(email: string): Promise<{ success: boolean; message?: string }> {
    if (!USE_MOBILE_MOCKS) {
      throw new Error('Mocks are disabled');
    }
    
    await mockDelay();
    return { success: true, message: 'OTP sent successfully' };
  },

  /**
   * Verify email OTP and return user status
   */
  async verifyEmailOtp(email: string, code: string): Promise<{ 
    invited: boolean; 
    accessToken?: string; 
    refreshToken?: string;
    user?: MockUser;
  }> {
    if (!USE_MOBILE_MOCKS) {
      throw new Error('Mocks are disabled');
    }
    
    await mockDelay();
    
    // Mock OTP code
    if (code !== '12345') {
      throw new Error('Invalid OTP code');
    }
    
    const user = mockUsers[email];
    if (user) {
      return {
        invited: user.isInvited,
        accessToken: `mock-access-token-${email}-${Date.now()}`,
        refreshToken: `mock-refresh-token-${email}-${Date.now()}`,
        user,
      };
    }
    
    return { invited: false };
  },

  /**
   * Request OTP for phone verification
   */
  async requestPhoneOtp(phone: string): Promise<{ success: boolean; message?: string }> {
    if (!USE_MOBILE_MOCKS) {
      throw new Error('Mocks are disabled');
    }
    
    await mockDelay();
    return { success: true, message: 'OTP sent to your phone' };
  },

  /**
   * Verify phone OTP
   */
  async verifyPhoneOtp(phone: string, code: string): Promise<{ success: boolean; message?: string }> {
    if (!USE_MOBILE_MOCKS) {
      throw new Error('Mocks are disabled');
    }
    
    await mockDelay();
    
    // Mock OTP code
    if (code !== '12345') {
      throw new Error('Invalid OTP code');
    }
    
    return { success: true, message: 'Phone verified successfully' };
  },

  /**
   * Get messages for the current user
   */
  async getMessages(): Promise<Array<{
    id: string;
    subject: string;
    body: string;
    sender: string;
    isRead: boolean;
    hasAttachment: boolean;
    createdAt: string;
  }>> {
    if (!USE_MOBILE_MOCKS) {
      throw new Error('Mocks are disabled');
    }
    
    await mockDelay();
    
    // Return messages for the invited user
    const user = mockUsers['invited@enout.local'];
    return user?.messages || [];
  },

  /**
   * Acknowledge a message
   */
  async ackMessage(messageId: string): Promise<{ success: boolean }> {
    if (!USE_MOBILE_MOCKS) {
      throw new Error('Mocks are disabled');
    }
    
    await mockDelay();
    
    // Mark message as read in mock data
    const user = mockUsers['invited@enout.local'];
    if (user) {
      const message = user.messages.find(m => m.id === messageId);
      if (message) {
        message.isRead = true;
      }
    }
    
    return { success: true };
  },

  /**
   * Get schedule for an event
   */
  async getSchedule(eventId: string): Promise<{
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
    if (!USE_MOBILE_MOCKS) {
      throw new Error('Mocks are disabled');
    }
    
    await mockDelay();
    
    const user = mockUsers['invited@enout.local'];
    return user?.schedule || {
      eventId,
      eventName: 'Mock Event',
      sessions: [],
    };
  },

  /**
   * Update user profile
   */
  async patchProfile(payload: Partial<MockUser['profile']>): Promise<{ success: boolean }> {
    if (!USE_MOBILE_MOCKS) {
      throw new Error('Mocks are disabled');
    }
    
    await mockDelay();
    
    const user = mockUsers['invited@enout.local'];
    if (user) {
      user.profile = { ...user.profile, ...payload };
    }
    
    return { success: true };
  },

  /**
   * Upload ID document
   */
  async uploadIdDoc(uri: string, documentType: string = 'passport'): Promise<{ 
    success: boolean; 
    documentId?: string;
    message?: string;
  }> {
    if (!USE_MOBILE_MOCKS) {
      throw new Error('Mocks are disabled');
    }
    
    await mockDelay(1000); // Simulate upload time
    
    const user = mockUsers['invited@enout.local'];
    if (user) {
      user.tasks.idUpload = 'completed';
    }
    
    return { 
      success: true, 
      documentId: `doc-${Date.now()}`,
      message: 'ID document uploaded successfully'
    };
  },

  /**
   * Complete registration form
   */
  async completeRegistrationForm(data: any): Promise<{ success: boolean }> {
    if (!USE_MOBILE_MOCKS) {
      throw new Error('Mocks are disabled');
    }
    
    await mockDelay();
    
    const user = mockUsers['invited@enout.local'];
    if (user) {
      user.tasks.registrationForm = 'completed';
      user.profile = { ...user.profile, ...data };
    }
    
    return { success: true };
  },

  /**
   * Complete phone verification
   */
  async completePhoneVerification(phone: string): Promise<{ success: boolean }> {
    if (!USE_MOBILE_MOCKS) {
      throw new Error('Mocks are disabled');
    }
    
    await mockDelay();
    
    const user = mockUsers['invited@enout.local'];
    if (user) {
      user.tasks.phoneVerification = 'completed';
      user.phone = phone;
    }
    
    return { success: true };
  },

  /**
   * Get current user data
   */
  async getCurrentUser(): Promise<MockUser | null> {
    if (!USE_MOBILE_MOCKS) {
      throw new Error('Mocks are disabled');
    }
    
    await mockDelay();
    return mockUsers['invited@enout.local'] || null;
  },

  /**
   * Get user tasks status
   */
  async getTasksStatus(): Promise<MockUser['tasks']> {
    if (!USE_MOBILE_MOCKS) {
      throw new Error('Mocks are disabled');
    }
    
    await mockDelay();
    const user = mockUsers['invited@enout.local'];
    return user?.tasks || {
      idUpload: 'pending',
      registrationForm: 'pending',
      phoneVerification: 'pending',
    };
  },
};

// Export individual functions for convenience
export const {
  requestEmailOtp,
  verifyEmailOtp,
  requestPhoneOtp,
  verifyPhoneOtp,
  getMessages,
  ackMessage,
  getSchedule,
  patchProfile,
  uploadIdDoc,
  completeRegistrationForm,
  completePhoneVerification,
  getCurrentUser,
  getTasksStatus,
} = mobileMocks;


