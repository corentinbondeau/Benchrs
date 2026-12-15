/**
 * Authentication Store
 * Manages user authentication state, login/logout, token management
 */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { User } from '@benchrs/shared';

export interface AuthState {
  // Data
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  login(email: string, password: string): Promise<void>;
  logout(): Promise<void>;
  refreshTokens(): Promise<void>;
  setUser(user: User): void;
  setToken(token: string, refreshToken: string): void;
  clearAuth(): void;

  // Computed
  isAuthenticated(): boolean;
  getMode(): 'club' | 'team';
}

export const useAuthStore = create<AuthState>()(
  immer((set, get) => ({
    user: null,
    token: null,
    refreshToken: null,
    isLoading: false,
    error: null,

    login: async (email: string, password: string) => {
      set((state) => {
        state.isLoading = true;
        state.error = null;
      });

      try {
        // TODO: Call API endpoint
        // const response = await apiClient.post('/auth/login', { email, password });
        // set((state) => {
        //   state.user = response.user;
        //   state.token = response.token;
        //   state.refreshToken = response.refresh_token;
        //   state.isLoading = false;
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Login failed';
          state.isLoading = false;
        });
        throw error;
      }
    },

    logout: async () => {
      set((state) => {
        state.isLoading = true;
      });

      try {
        // TODO: Call API logout endpoint
        // await apiClient.post('/auth/logout');
        get().clearAuth();
      } catch (error) {
        // Even if API fails, clear local auth
        get().clearAuth();
      }
    },

    refreshTokens: async () => {
      const { refreshToken } = get();
      if (!refreshToken) throw new Error('No refresh token available');

      try {
        // TODO: Call API refresh endpoint
        // const response = await apiClient.post('/auth/refresh', { refresh_token: refreshToken });
        // set((state) => {
        //   state.token = response.token;
        //   state.refreshToken = response.refresh_token;
        // });
      } catch (error) {
        get().clearAuth();
        throw error;
      }
    },

    setUser: (user: User) => {
      set((state) => {
        state.user = user;
        state.error = null;
      });
    },

    setToken: (token: string, refreshToken: string) => {
      set((state) => {
        state.token = token;
        state.refreshToken = refreshToken;
      });
    },

    clearAuth: () => {
      set((state) => {
        state.user = null;
        state.token = null;
        state.refreshToken = null;
        state.error = null;
      });
    },

    isAuthenticated: () => {
      const { user, token } = get();
      return !!(user && token);
    },

    getMode: () => {
      const { user } = get();
      return user?.account_type || 'team';
    },
  }))
);
