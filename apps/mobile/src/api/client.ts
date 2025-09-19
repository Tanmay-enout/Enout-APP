import axios, { AxiosInstance, AxiosResponse } from 'axios';
import * as SecureStore from 'expo-secure-store';
import { config } from '../config';

// Create axios instance
const apiClient: AxiosInstance = axios.create({
  baseURL: config.apiBaseUrl,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach auth token
apiClient.interceptors.request.use(
  async (config) => {
    try {
      const token = await SecureStore.getItemAsync('accessToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.warn('Failed to get access token:', error);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Clear invalid token
      await SecureStore.deleteItemAsync('accessToken');
      await SecureStore.deleteItemAsync('refreshToken');
    }
    return Promise.reject(error);
  }
);

// API helper functions
export const api = {
  // Auth endpoints
  requestOtp: (email: string): Promise<AxiosResponse<{ ok: boolean; debugCode?: string }>> =>
    apiClient.post('/auth/request-otp', { email }),

  verifyOtp: (email: string, code: string): Promise<AxiosResponse<{
    accessToken: string;
    refreshToken: string;
    user: { id: string; email: string; role: string };
  }>> =>
    apiClient.post('/auth/verify-otp', { email, code }),

  getMe: (): Promise<AxiosResponse<{
    id: string;
    email: string;
    name: string | null;
    createdAt: string;
  }>> =>
    apiClient.get('/auth/me'),

  // Events endpoint
  getEvents: (): Promise<AxiosResponse<any[]>> =>
    apiClient.get('/events'),

  // Messages endpoints
  getMessages: (): Promise<AxiosResponse<Array<{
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
  }>>> =>
    apiClient.get('/messages'),

  getMessage: (id: string): Promise<AxiosResponse<{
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
  }>> =>
    apiClient.get(`/messages/${id}`),

  markMessageAsRead: (id: string): Promise<AxiosResponse<{ success: boolean }>> =>
    apiClient.post(`/messages/${id}/read`),

  getEvent: (id: string): Promise<AxiosResponse<{
    id: string;
    title: string;
    description: string;
    startDate: string;
    endDate: string;
    location: string;
    timezone: string;
  }>> =>
    apiClient.get(`/events/${id}`),

  getDocument: (id: string): Promise<AxiosResponse<{
    id: string;
    name: string;
    url: string;
    type: string;
    uploadedAt: string;
    size: number;
  }>> =>
    apiClient.get(`/documents/${id}`),
};

export default apiClient;
