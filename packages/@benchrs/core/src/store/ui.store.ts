/**
 * UI/UX Store
 * Manages theme, navigation, modals, and UI state
 */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

export type Theme = 'light' | 'dark' | 'system';

export interface UIState {
  // Theme
  theme: Theme;
  isDarkMode: boolean;

  // Navigation
  currentRoute: string;
  previousRoute: string | null;

  // Modals & Sheets
  activeModal: string | null;
  activeSheet: string | null;
  modalData: Record<string, unknown>;

  // Toast/Alerts
  toasts: Array<{
    id: string;
    message: string;
    type: 'success' | 'error' | 'warning' | 'info';
    duration?: number;
  }>;

  // Loading states
  loadingStates: Record<string, boolean>;

  // Actions
  setTheme(theme: Theme): void;
  toggleTheme(): void;
  navigate(route: string): void;
  openModal(modalId: string, data?: Record<string, unknown>): void;
  closeModal(): void;
  openSheet(sheetId: string): void;
  closeSheet(): void;
  showToast(
    message: string,
    type: 'success' | 'error' | 'warning' | 'info',
    duration?: number
  ): void;
  dismissToast(toastId: string): void;
  setLoading(key: string, loading: boolean): void;
}

export const useUIStore = create<UIState>()(
  immer((set, get) => ({
    theme: 'system',
    isDarkMode: false,
    currentRoute: '/',
    previousRoute: null,
    activeModal: null,
    activeSheet: null,
    modalData: {},
    toasts: [],
    loadingStates: {},

    setTheme: (theme: Theme) => {
      set((state) => {
        state.theme = theme;
        // Update isDarkMode based on preference and system
        if (theme === 'system') {
          state.isDarkMode = window.matchMedia('(prefers-color-scheme: dark)').matches;
        } else {
          state.isDarkMode = theme === 'dark';
        }
      });
    },

    toggleTheme: () => {
      set((state) => {
        state.theme = state.theme === 'dark' ? 'light' : 'dark';
        state.isDarkMode = !state.isDarkMode;
      });
    },

    navigate: (route: string) => {
      set((state) => {
        state.previousRoute = state.currentRoute;
        state.currentRoute = route;
      });
    },

    openModal: (modalId: string, data?: Record<string, unknown>) => {
      set((state) => {
        state.activeModal = modalId;
        if (data) state.modalData = data;
      });
    },

    closeModal: () => {
      set((state) => {
        state.activeModal = null;
        state.modalData = {};
      });
    },

    openSheet: (sheetId: string) => {
      set((state) => {
        state.activeSheet = sheetId;
      });
    },

    closeSheet: () => {
      set((state) => {
        state.activeSheet = null;
      });
    },

    showToast: (
      message: string,
      type: 'success' | 'error' | 'warning' | 'info',
      duration = 3000
    ) => {
      const id = `toast-${Date.now()}`;
      set((state) => {
        state.toasts.push({ id, message, type, duration });
      });

      if (duration > 0) {
        setTimeout(() => {
          get().dismissToast(id);
        }, duration);
      }
    },

    dismissToast: (toastId: string) => {
      set((state) => {
        state.toasts = state.toasts.filter((t) => t.id !== toastId);
      });
    },

    setLoading: (key: string, loading: boolean) => {
      set((state) => {
        state.loadingStates[key] = loading;
      });
    },
  }))
);
