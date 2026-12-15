/**
 * @benchrs/data - IndexedDB Adapter
 * Browser storage for offline-first sync
 */

import type { IDatabase } from './db.types';
import type {
  User,
  Team,
  Event,
  TeamMember,
  ChatMessage,
  SyncQueue,
  SyncMetadata,
} from '@benchrs/shared';

const DB_NAME = 'benchrs';
const DB_VERSION = 1;

const STORES = {
  users: 'users',
  teams: 'teams',
  events: 'events',
  teamMembers: 'teamMembers',
  messages: 'messages',
  syncQueue: 'syncQueue',
  syncMetadata: 'syncMetadata',
};

export class IndexedDBAdapter implements IDatabase {
  private db: IDBDatabase | null = null;

  async initialize(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Create stores
        if (!db.objectStoreNames.contains(STORES.users)) {
          db.createObjectStore(STORES.users, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.teams)) {
          db.createObjectStore(STORES.teams, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.events)) {
          const store = db.createObjectStore(STORES.events, { keyPath: 'id' });
          store.createIndex('team_id', 'team_id', { unique: false });
          store.createIndex('status', 'status', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORES.teamMembers)) {
          const store = db.createObjectStore(STORES.teamMembers, { keyPath: 'id' });
          store.createIndex('team_id', 'team_id', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORES.messages)) {
          const store = db.createObjectStore(STORES.messages, { keyPath: 'id' });
          store.createIndex('team_id', 'team_id', { unique: false });
          store.createIndex('timestamp', 'timestamp', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORES.syncQueue)) {
          db.createObjectStore(STORES.syncQueue, { keyPath: 'id', autoIncrement: true });
        }
        if (!db.objectStoreNames.contains(STORES.syncMetadata)) {
          db.createObjectStore(STORES.syncMetadata, { keyPath: 'key' });
        }
      };
    });
  }

  async get<T>(store: string, key: string | number): Promise<T | null> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const request = this.db!.transaction(store, 'readonly')
        .objectStore(store)
        .get(key);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result || null);
    });
  }

  async getAll<T>(store: string): Promise<T[]> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const request = this.db!.transaction(store, 'readonly')
        .objectStore(store)
        .getAll();

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  }

  async put<T>(store: string, value: T): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const request = this.db!.transaction(store, 'readwrite')
        .objectStore(store)
        .put(value);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  async delete(store: string, key: string | number): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const request = this.db!.transaction(store, 'readwrite')
        .objectStore(store)
        .delete(key);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  async clear(store: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const request = this.db!.transaction(store, 'readwrite')
        .objectStore(store)
        .clear();

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  async query<T>(
    store: string,
    index?: string,
    value?: any
  ): Promise<T[]> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(store, 'readonly');
      const objectStore = transaction.objectStore(store);

      let request: IDBRequest;

      if (index && value !== undefined) {
        request = objectStore.index(index).getAll(value);
      } else {
        request = objectStore.getAll();
      }

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  }

  async transaction<T>(
    stores: string[],
    callback: (tx: IDBTransaction) => Promise<T>
  ): Promise<T> {
    if (!this.db) throw new Error('Database not initialized');

    const tx = this.db.transaction(stores, 'readwrite');
    return callback(tx);
  }

  async clearAll(): Promise<void> {
    for (const store of Object.values(STORES)) {
      await this.clear(store);
    }
  }

  async close(): Promise<void> {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}

// Singleton instance
let indexedDBInstance: IndexedDBAdapter | null = null;

export async function getIndexedDBAdapter(): Promise<IndexedDBAdapter> {
  if (!indexedDBInstance) {
    indexedDBInstance = new IndexedDBAdapter();
    await indexedDBInstance.initialize();
  }
  return indexedDBInstance;
}
