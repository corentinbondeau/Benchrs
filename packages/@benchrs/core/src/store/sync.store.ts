/**
 * Sync Store
 * Manages offline-first sync, queue management, and conflict resolution
 */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { SyncQueue, SyncStatus } from '@benchrs/shared';

export interface SyncState {
  // Data
  queue: SyncQueue[];
  status: SyncStatus;
  isOnline: boolean;
  isSyncing: boolean;

  // Actions
  addToQueue(item: Omit<SyncQueue, 'id' | 'created_at' | 'status'>): void;
  processQueue(): Promise<void>;
  markAsSynced(queueId: string): void;
  markAsFailed(queueId: string, error: string): void;
  setOnlineStatus(isOnline: boolean): void;
  clearQueue(): void;
  clearFailed(): void;
  retryFailed(): Promise<void>;

  // Computed
  getPendingCount(): number;
  getFailedCount(): number;
  getSyncProgress(): number;
}

export const useSyncStore = create<SyncState>()(
  immer((set, get) => ({
    queue: [],
    status: {
      is_syncing: false,
      pending_items: 0,
      failed_items: 0,
      total_synced: 0,
    },
    isOnline: true,
    isSyncing: false,

    addToQueue: (item) => {
      set((state) => {
        state.queue.push({
          id: `sync-${Date.now()}`,
          ...item,
          status: 'pending',
          retry_count: 0,
          created_at: new Date(),
        } as SyncQueue);
        state.status.pending_items = state.queue.filter(
          (q) => q.status === 'pending'
        ).length;
      });
    },

    processQueue: async () => {
      const { queue, isOnline } = get();
      if (!isOnline || queue.length === 0) return;

      set((state) => {
        state.isSyncing = true;
        state.status.is_syncing = true;
      });

      try {
        for (const item of queue.filter((q) => q.status === 'pending')) {
          try {
            // TODO: Call API endpoint based on operation type
            // await apiClient[item.operation](`/${item.entity_type}s/${item.entity_id}`, item.payload);

            get().markAsSynced(item.id);
          } catch (error) {
            const errorMsg = error instanceof Error ? error.message : 'Unknown error';
            if (item.retry_count < 3) {
              // Retry up to 3 times
              set((state) => {
                const queueItem = state.queue.find((q) => q.id === item.id);
                if (queueItem) queueItem.retry_count += 1;
              });
            } else {
              get().markAsFailed(item.id, errorMsg);
            }
          }
        }
      } finally {
        set((state) => {
          state.isSyncing = false;
          state.status.is_syncing = false;
        });
      }
    },

    markAsSynced: (queueId: string) => {
      set((state) => {
        const item = state.queue.find((q) => q.id === queueId);
        if (item) {
          item.status = 'synced';
          item.synced_at = new Date();
        }
        state.status.total_synced += 1;
        state.status.pending_items = state.queue.filter(
          (q) => q.status === 'pending'
        ).length;
      });
    },

    markAsFailed: (queueId: string, error: string) => {
      set((state) => {
        const item = state.queue.find((q) => q.id === queueId);
        if (item) {
          item.status = 'failed';
          item.error = error;
        }
        state.status.failed_items = state.queue.filter(
          (q) => q.status === 'failed'
        ).length;
      });
    },

    setOnlineStatus: (isOnline: boolean) => {
      set((state) => {
        state.isOnline = isOnline;
      });

      // Auto-sync when coming back online
      if (isOnline) {
        get().processQueue();
      }
    },

    clearQueue: () => {
      set((state) => {
        state.queue = [];
        state.status.pending_items = 0;
      });
    },

    clearFailed: () => {
      set((state) => {
        state.queue = state.queue.filter((q) => q.status !== 'failed');
        state.status.failed_items = 0;
      });
    },

    retryFailed: async () => {
      set((state) => {
        state.queue.forEach((q) => {
          if (q.status === 'failed') {
            q.status = 'pending';
            q.retry_count = 0;
          }
        });
      });

      await get().processQueue();
    },

    getPendingCount: () => {
      return get().queue.filter((q) => q.status === 'pending').length;
    },

    getFailedCount: () => {
      return get().queue.filter((q) => q.status === 'failed').length;
    },

    getSyncProgress: () => {
      const { queue } = get();
      if (queue.length === 0) return 100;
      const synced = queue.filter((q) => q.status === 'synced').length;
      return Math.round((synced / queue.length) * 100);
    },
  }))
);
