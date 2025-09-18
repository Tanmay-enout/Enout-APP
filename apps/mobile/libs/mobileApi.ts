// Mobile API client for Enout app
import { config } from '../src/config';

export interface CheckEmailResponse {
  invited: boolean;
}

export interface RequestOtpResponse {
  success: boolean;
}

class MobileApiClient {
  private baseUrl: string;

  constructor() {
    this.baseUrl = config.apiBaseUrl;
  }

  async checkEmail(email: string): Promise<CheckEmailResponse> {
    try {
      // For now, return mock data since API might not be ready
      console.log('Checking email:', email);
      
      // Mock response - in real implementation, this would call your API
      return {
        invited: true // Assume all emails are invited for development
      };
    } catch (error) {
      console.error('Error checking email:', error);
      throw new Error('Failed to check email');
    }
  }

  async requestOtp(email: string): Promise<RequestOtpResponse> {
    try {
      console.log('Requesting OTP for:', email);
      
      // Mock response - in real implementation, this would call your API
      return {
        success: true
      };
    } catch (error) {
      console.error('Error requesting OTP:', error);
      throw new Error('Failed to request OTP');
    }
  }
}

export const mobileApi = new MobileApiClient();
