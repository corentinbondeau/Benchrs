/**
 * Chat Store
 * Manages chat messages and communication
 */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { ChatMessage, Notification } from '@benchrs/shared';

export interface ChatState {
  // Data
  messages: ChatMessage[];
  notifications: Notification[];
  currentChannel: string | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  loadMessages(teamId: string, channelId: string): Promise<void>;
  sendMessage(teamId: string, channelId: string, content: string): Promise<void>;
  deleteMessage(messageId: string): Promise<void>;
  loadNotifications(userId: string): Promise<void>;
  markNotificationAsRead(notificationId: string): Promise<void>;
  subscribeToMessages(teamId: string, channelId: string): () => void;

  // Computed
  getMessagesByChannel(channelId: string): ChatMessage[];
  getUnreadNotifications(): Notification[];
  getUnreadCount(): number;
}

export const useChatStore = create<ChatState>()(
  immer((set, get) => ({
    messages: [],
    notifications: [],
    currentChannel: null,
    isLoading: false,
    error: null,

    loadMessages: async (teamId: string, channelId: string) => {
      set((state) => {
        state.isLoading = true;
        state.error = null;
        state.currentChannel = channelId;
      });

      try {
        // TODO: Call API endpoint
        // const messages = await apiClient.get(`/teams/${teamId}/chat/${channelId}/messages`);

        // set((state) => {
        //   state.messages = messages;
        //   state.isLoading = false;
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to load messages';
          state.isLoading = false;
        });
      }
    },

    sendMessage: async (teamId: string, channelId: string, content: string) => {
      try {
        // TODO: Call API endpoint
        // const message = await apiClient.post(`/teams/${teamId}/chat/${channelId}/messages`, {
        //   content,
        // });

        // set((state) => {
        //   state.messages.push(message);
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to send message';
        });
        throw error;
      }
    },

    deleteMessage: async (messageId: string) => {
      try {
        // TODO: Call API endpoint
        // await apiClient.delete(`/chat/messages/${messageId}`);

        // set((state) => {
        //   state.messages = state.messages.filter(m => m.id !== messageId);
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to delete message';
        });
        throw error;
      }
    },

    loadNotifications: async (userId: string) => {
      try {
        // TODO: Call API endpoint
        // const notifications = await apiClient.get(`/users/${userId}/notifications`);

        // set((state) => {
        //   state.notifications = notifications;
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to load notifications';
        });
      }
    },

    markNotificationAsRead: async (notificationId: string) => {
      try {
        // TODO: Call API endpoint
        // await apiClient.put(`/notifications/${notificationId}/read`);

        // set((state) => {
        //   const notif = state.notifications.find(n => n.id === notificationId);
        //   if (notif) notif.read_at = new Date();
        // });
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Failed to mark notification as read';
        });
      }
    },

    subscribeToMessages: (teamId: string, channelId: string) => {
      // TODO: Implement real-time subscription (Supabase Realtime, WebSocket, etc.)
      return () => {
        // Cleanup subscription
      };
    },

    getMessagesByChannel: (channelId: string) => {
      return get().messages.filter((m) => m.channel_id === channelId);
    },

    getUnreadNotifications: () => {
      return get().notifications.filter((n) => !n.read_at);
    },

    getUnreadCount: () => {
      return get().getUnreadNotifications().length;
    },
  }))
);
