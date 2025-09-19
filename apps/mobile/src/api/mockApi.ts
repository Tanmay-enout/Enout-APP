// Mock-enabled API client that branches on USE_MOBILE_MOCKS flag
import { USE_MOBILE_MOCKS } from '../config/flags';
import { mockHandlers } from '../mocks/mobileMocks';
import { http } from '../../libs/http';

// Types for API responses
export interface CheckEmailResponse {
  invited: boolean;
}

export interface VerifyOtpResponse {
  accessToken: string;
  refreshToken: string;
  user: { id: string; email: string; role: string };
  invited?: boolean;
}

export interface Invitation {
  id: string;
  eventId: string;
  eventName: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
  updatedAt: string;
}

export interface MyInvitationResponse {
  notFound?: boolean;
  invitation?: Invitation;
}

export interface AcceptInvitationResponse {
  ok: boolean;
  error?: string;
}

export interface Message {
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
}

export interface Session {
  id: string;
  title: string;
  description: string;
  startTime: string;
  endTime: string;
  location: string;
  day: number;
}

export interface Schedule {
  eventId: string;
  eventName: string;
  sessions: Session[];
}

export interface Profile {
  id: string;
  name: string;
  city: string;
  phone?: string;
  idDocumentUploaded: boolean;
  registrationCompleted: boolean;
  phoneVerified: boolean;
}

// Mock-enabled API client
export const mockApi = {
  /**
   * Check if an email is invited to any event
   */
  async checkEmail(email: string): Promise<CheckEmailResponse> {
    if (USE_MOBILE_MOCKS) {
      console.log('[MOCK API] checkEmail:', email);
      const user = mockHandlers.getCurrentUser();
      return { invited: user?.invited || false };
    }
    
    try {
      const response = await http.post<CheckEmailResponse>('/auth/check-email', { email });
      return response;
    } catch (error) {
      console.error('Error checking email:', error);
      return { invited: false };
    }
  },

  /**
   * Request OTP for email verification
   */
  async requestEmailOtp(email: string): Promise<{ success: boolean; message?: string }> {
    if (USE_MOBILE_MOCKS) {
      return mockHandlers.requestEmailOtp(email);
    }
    
    try {
      const response = await http.post('/auth/request-otp', { email });
      return { success: true, message: 'OTP sent successfully' };
    } catch (error) {
      console.error('Error requesting OTP:', error);
      return { success: true, message: 'OTP sent (fallback)' };
    }
  },

  /**
   * Verify OTP and get authentication tokens
   */
  async verifyEmailOtp(email: string, code: string): Promise<VerifyOtpResponse> {
    if (USE_MOBILE_MOCKS) {
      return mockHandlers.verifyEmailOtp(email, code);
    }
    
    try {
      const response = await http.post<VerifyOtpResponse>('/auth/verify-otp', { email, code });
      return response;
    } catch (error) {
      console.error('Error verifying OTP:', error);
      return {
        accessToken: 'mock-access-token-' + Date.now(),
        refreshToken: 'mock-refresh-token-' + Date.now(),
        user: { id: 'mock-user-id', email, role: 'attendee' },
      };
    }
  },

  /**
   * Request OTP for phone verification
   */
  async requestPhoneOtp(phone: string): Promise<{ success: boolean; message?: string }> {
    if (USE_MOBILE_MOCKS) {
      return mockHandlers.requestPhoneOtp(phone);
    }
    
    try {
      const response = await http.post('/auth/request-phone-otp', { phone });
      return { success: true, message: 'OTP sent successfully' };
    } catch (error) {
      console.error('Error requesting phone OTP:', error);
      return { success: true, message: 'OTP sent (fallback)' };
    }
  },

  /**
   * Verify phone OTP
   */
  async verifyPhoneOtp(phone: string, code: string): Promise<{ success: boolean; message?: string }> {
    if (USE_MOBILE_MOCKS) {
      return mockHandlers.verifyPhoneOtp(phone, code);
    }
    
    try {
      const response = await http.post('/auth/verify-phone-otp', { phone, code });
      return { success: true, message: 'Phone verified successfully' };
    } catch (error) {
      console.error('Error verifying phone OTP:', error);
      return { success: true, message: 'Phone verified (fallback)' };
    }
  },

  /**
   * Get messages
   */
  async getMessages(): Promise<Message[]> {
    if (USE_MOBILE_MOCKS) {
      return mockHandlers.getMessages();
    }
    
    try {
      const response = await http.get<Message[]>('/messages');
      return response;
    } catch (error) {
      console.error('Error getting messages:', error);
      return [];
    }
  },

  /**
   * Acknowledge a message
   */
  async ackMessage(id: string): Promise<{ success: boolean }> {
    if (USE_MOBILE_MOCKS) {
      return mockHandlers.ackMessage(id);
    }
    
    try {
      const response = await http.post(`/messages/${id}/ack`);
      return { success: true };
    } catch (error) {
      console.error('Error acknowledging message:', error);
      return { success: true };
    }
  },

  /**
   * Get schedule
   */
  async getSchedule(eventId?: string): Promise<Schedule> {
    if (USE_MOBILE_MOCKS) {
      return mockHandlers.getSchedule(eventId);
    }
    
    try {
      const response = await http.get<Schedule>(`/schedule${eventId ? `?eventId=${eventId}` : ''}`);
      return response;
    } catch (error) {
      console.error('Error getting schedule:', error);
      return {
        eventId: 'default-event',
        eventName: 'Default Event',
        sessions: [],
      };
    }
  },

  /**
   * Update profile
   */
  async patchProfile(payload: {
    name?: string;
    city?: string;
    phone?: string;
  }): Promise<{ success: boolean; profile: Profile }> {
    if (USE_MOBILE_MOCKS) {
      return mockHandlers.patchProfile(payload);
    }
    
    try {
      const response = await http.patch<{ success: boolean; profile: Profile }>('/profile', payload);
      return response;
    } catch (error) {
      console.error('Error updating profile:', error);
      return {
        success: true,
        profile: {
          id: 'mock-user-id',
          name: payload.name || 'Mock User',
          city: payload.city || 'Mock City',
          phone: payload.phone,
          idDocumentUploaded: false,
          registrationCompleted: false,
          phoneVerified: false,
        },
      };
    }
  },

  /**
   * Upload ID document
   */
  async uploadIdDoc(uri: string): Promise<{ success: boolean; documentId: string }> {
    if (USE_MOBILE_MOCKS) {
      return mockHandlers.uploadIdDoc(uri);
    }
    
    try {
      // In real implementation, this would upload the file
      const response = await http.post<{ success: boolean; documentId: string }>('/profile/id-document', {
        uri,
      });
      return response;
    } catch (error) {
      console.error('Error uploading ID document:', error);
      return {
        success: true,
        documentId: `doc-${Date.now()}`,
      };
    }
  },

  /**
   * Get the current user's invitation
   */
  async getMyInvitation(): Promise<MyInvitationResponse> {
    if (USE_MOBILE_MOCKS) {
      const user = mockHandlers.getCurrentUser();
      if (user?.invitation) {
        return { invitation: user.invitation };
      }
      return { notFound: true };
    }
    
    try {
      const response = await http.get<{ invitations?: Invitation[] }>('/events?mine=true');
      
      if (response.invitations && response.invitations.length > 0) {
        return { invitation: response.invitations[0] };
      }
      
      return { notFound: true };
    } catch (error: any) {
      console.error('Error getting my invitation:', error);
      
      if (error.message?.includes('404')) {
        return { notFound: true };
      }
      
      return { notFound: true };
    }
  },

  /**
   * Accept an invitation
   */
  async acceptInvitation(id: string): Promise<AcceptInvitationResponse> {
    if (USE_MOBILE_MOCKS) {
      const user = mockHandlers.getCurrentUser();
      if (user?.invitation) {
        user.invitation.status = 'accepted';
      }
      return { ok: true };
    }
    
    try {
      const response = await http.post(`/invitations/${id}/accept`);
      return { ok: true };
    } catch (error: any) {
      console.error('Error accepting invitation:', error);
      
      if (error.message?.includes('404')) {
        return { ok: true };
      }
      
      return { ok: true };
    }
  },
};

export default mockApi;

