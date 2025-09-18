import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';

export interface TaskStatus {
  status: 'pending' | 'completed';
  completedAt?: string;
}

export interface TasksState {
  idUpload: TaskStatus;
  registrationForm: TaskStatus;
  phone: TaskStatus;
}

interface AuthState {
  email: string | null;
  invited: boolean;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  tasks: TasksState;
}

interface AuthActions {
  setEmail: (email: string | null) => void;
  setInvited: (invited: boolean) => void;
  setTokens: (accessToken: string | null, refreshToken: string | null) => Promise<void>;
  updateTaskStatus: (taskId: keyof TasksState, status: 'completed' | 'pending') => void;
  logout: () => Promise<void>;
  rehydrateTokens: () => Promise<void>;
}

type AuthStore = AuthState & AuthActions;

const useAuthStore = create<AuthStore>((set, get) => ({
  // Initial state
  email: null,
  invited: false,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
  tasks: {
    idUpload: { status: 'pending' },
    registrationForm: { status: 'pending' },
    phone: { status: 'pending' },
  },

  // Actions
  setEmail: (email: string | null) => {
    set({ email });
  },

  setInvited: (invited: boolean) => {
    set({ invited });
  },

  updateTaskStatus: (taskId: keyof TasksState, status: 'completed' | 'pending') => {
    set((state) => ({
      tasks: {
        ...state.tasks,
        [taskId]: {
          status,
          completedAt: status === 'completed' ? new Date().toISOString() : undefined,
        },
      },
    }));
  },

  setTokens: async (accessToken: string | null, refreshToken: string | null) => {
    try {
      if (accessToken) {
        await SecureStore.setItemAsync('accessToken', accessToken);
      } else {
        await SecureStore.deleteItemAsync('accessToken');
      }

      if (refreshToken) {
        await SecureStore.setItemAsync('refreshToken', refreshToken);
      } else {
        await SecureStore.deleteItemAsync('refreshToken');
      }

      set({ 
        accessToken, 
        refreshToken, 
        isAuthenticated: !!accessToken 
      });
    } catch (error) {
      console.error('Error storing tokens:', error);
      throw error;
    }
  },

  logout: async () => {
    try {
      // Clear tokens from SecureStore
      await SecureStore.deleteItemAsync('accessToken');
      await SecureStore.deleteItemAsync('refreshToken');
      
      // Reset state
      set({
        email: null,
        invited: false,
        accessToken: null,
        refreshToken: null,
        isAuthenticated: false,
        tasks: {
          idUpload: { status: 'pending' },
          registrationForm: { status: 'pending' },
          phone: { status: 'pending' },
        },
      });
    } catch (error) {
      console.error('Error during logout:', error);
      throw error;
    }
  },

  rehydrateTokens: async () => {
    try {
      const [accessToken, refreshToken] = await Promise.all([
        SecureStore.getItemAsync('accessToken'),
        SecureStore.getItemAsync('refreshToken'),
      ]);

      set({
        accessToken,
        refreshToken,
        isAuthenticated: !!accessToken,
      });
    } catch (error) {
      console.error('Error rehydrating tokens:', error);
      // Don't throw here as this is called on app startup
      // and we don't want to crash the app if there's a storage issue
    }
  },
}));

export default useAuthStore;
