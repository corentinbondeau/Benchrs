/**
 * @benchrs/data - Sync Manager (Offline-first synchronization)
 */

import type { SyncQueue, SyncMetadata } from '@benchrs/shared';

// Lazy imports with fallback
let getIndexedDBAdapter: any = async () => null;
let apiClient: any = {};

try {
  ({ getIndexedDBAdapter } = require('./indexeddb'));
} catch (e) {
  console.warn('IndexedDB adapter not available');
}

try {
  ({ apiClient } = require('./api'));
} catch (e) {
  console.warn('API client not available');
}

export type SyncOperation = 'CREATE' | 'UPDATE' | 'DELETE';
export type SyncStatus = 'pending' | 'syncing' | 'synced' | 'failed';

interface QueuedOperation {
  id: string;
  entity: string;
  entityId: string;
  operation: SyncOperation;
  payload: any;
  status: SyncStatus;
  timestamp: number;
  retries: number;
  error?: string;
}

export class SyncManager {
  private db: Awaited<ReturnType<typeof getIndexedDBAdapter>> | null = null;
  private syncInProgress = false;
  private retryInterval = 5000; // 5 seconds
  private maxRetries = 3;

  async initialize() {
    this.db = await getIndexedDBAdapter();
  }

  /**
   * Queue an operation for sync
   */
  async queueOperation(
    entity: string,
    entityId: string,
    operation: SyncOperation,
    payload: any
  ): Promise<string> {
    if (!this.db) throw new Error('SyncManager not initialized');

    const id = `${entity}_${entityId}_${Date.now()}`;
    const queuedOp: QueuedOperation = {
      id,
      entity,
      entityId,
      operation,
      payload,
      status: 'pending',
      timestamp: Date.now(),
      retries: 0,
    };

    await this.db.put('syncQueue', queuedOp);
    return id;
  }

  /**
   * Get pending operations
   */
  async getPendingOperations(): Promise<QueuedOperation[]> {
    if (!this.db) throw new Error('SyncManager not initialized');

    const all = await this.db.getAll('syncQueue') as QueuedOperation[];
    return all.filter(
      (op: QueuedOperation) => op.status === 'pending' || op.status === 'failed'
    );
  }

  /**
   * Sync pending operations with server
   */
  async syncAll(): Promise<{ synced: number; failed: number }> {
    if (this.syncInProgress) return { synced: 0, failed: 0 };

    this.syncInProgress = true;
    let synced = 0;
    let failed = 0;

    try {
      const pending = await this.getPendingOperations();

      for (const op of pending) {
        try {
          await this.syncOperation(op);
          synced++;
          await this.db!.delete('syncQueue', op.id);
        } catch (error) {
          failed++;
          op.retries++;
          op.status = op.retries >= this.maxRetries ? 'failed' : 'pending';
          op.error = String(error);
          await this.db!.put('syncQueue', op);
        }
      }
    } finally {
      this.syncInProgress = false;
    }

    return { synced, failed };
  }

  /**
   * Sync a single operation
   */
  private async syncOperation(op: QueuedOperation): Promise<void> {
    const { entity, operation, payload, entityId } = op;

    // Map entity types to API endpoints
    const endpoints: Record<string, string> = {
      event: '/events',
      team: '/teams',
      member: '/members',
      message: '/messages',
    };

    const endpoint = endpoints[entity];
    if (!endpoint) throw new Error(`Unknown entity: ${entity}`);

    switch (operation) {
      case 'CREATE':
        await apiClient.post(endpoint, payload);
        break;
      case 'UPDATE':
        await apiClient.put(`${endpoint}/${entityId}`, payload);
        break;
      case 'DELETE':
        await apiClient.delete(`${endpoint}/${entityId}`);
        break;
    }
  }

  /**
   * Get sync metadata
   */
  async getSyncMetadata(key: string): Promise<any> {
    if (!this.db) throw new Error('SyncManager not initialized');

    const data = await this.db.get('syncMetadata', key);
    return data?.value;
  }

  /**
   * Set sync metadata (last sync time, etc.)
   */
  async setSyncMetadata(key: string, value: any): Promise<void> {
    if (!this.db) throw new Error('SyncManager not initialized');

    await this.db.put('syncMetadata', { key, value });
  }

  /**
   * Get sync status
   */
  async getSyncStatus(): Promise<{
    pending: number;
    synced: number;
    failed: number;
    lastSyncTime: number | null;
  }> {
    if (!this.db) throw new Error('SyncManager not initialized');

    const all = await this.db.getAll('syncQueue') as QueuedOperation[];
    const lastSyncTime = await this.getSyncMetadata('lastSyncTime');

    return {
      pending: all.filter((op: QueuedOperation) => op.status === 'pending').length,
      synced: all.filter((op: QueuedOperation) => op.status === 'synced').length,
      failed: all.filter((op: QueuedOperation) => op.status === 'failed').length,
      lastSyncTime: lastSyncTime || null,
    };
  }
}

// Singleton
let syncManagerInstance: SyncManager | null = null;

export async function getSyncManager(): Promise<SyncManager> {
  if (!syncManagerInstance) {
    syncManagerInstance = new SyncManager();
    await syncManagerInstance.initialize();
  }
  return syncManagerInstance;
}
