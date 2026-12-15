/**
 * Database Abstraction Layer
 * Supports Realm (mobile) and IndexedDB (web)
 */

import type { RealmObject, IndexedDBEntry } from '@benchrs/shared';

export interface IDatabase {
  initialize(mode: 'club' | 'team'): Promise<void>;
  close(): Promise<void>;
  
  // CRUD Operations
  create<T>(collection: string, data: T): Promise<T>;
  read<T>(collection: string, id: string): Promise<T | null>;
  readAll<T>(collection: string): Promise<T[]>;
  update<T>(collection: string, id: string, data: Partial<T>): Promise<T>;
  delete(collection: string, id: string): Promise<void>;
  deleteAll(collection: string): Promise<void>;
  
  // Query
  query<T>(
    collection: string,
    predicate: (item: T) => boolean
  ): Promise<T[]>;
  
  // Transactions
  transaction<T>(fn: () => Promise<T>): Promise<T>;
  
  // Sync metadata
  getLastSync(collection: string): Promise<Date | null>;
  setLastSync(collection: string, date: Date): Promise<void>;
  
  // Clear all
  clear(): Promise<void>;
}

export class DatabaseAdapter implements IDatabase {
  protected adapter: IDatabase;

  constructor(adapter: IDatabase) {
    this.adapter = adapter;
  }

  async initialize(mode: 'club' | 'team'): Promise<void> {
    return this.adapter.initialize(mode);
  }

  async close(): Promise<void> {
    return this.adapter.close();
  }

  async create<T>(collection: string, data: T): Promise<T> {
    return this.adapter.create(collection, data);
  }

  async read<T>(collection: string, id: string): Promise<T | null> {
    return this.adapter.read<T>(collection, id);
  }

  async readAll<T>(collection: string): Promise<T[]> {
    return this.adapter.readAll<T>(collection);
  }

  async update<T>(collection: string, id: string, data: Partial<T>): Promise<T> {
    return this.adapter.update(collection, id, data);
  }

  async delete(collection: string, id: string): Promise<void> {
    return this.adapter.delete(collection, id);
  }

  async deleteAll(collection: string): Promise<void> {
    return this.adapter.deleteAll(collection);
  }

  async query<T>(
    collection: string,
    predicate: (item: T) => boolean
  ): Promise<T[]> {
    return this.adapter.query(collection, predicate);
  }

  async transaction<T>(fn: () => Promise<T>): Promise<T> {
    return this.adapter.transaction(fn);
  }

  async getLastSync(collection: string): Promise<Date | null> {
    return this.adapter.getLastSync(collection);
  }

  async setLastSync(collection: string, date: Date): Promise<void> {
    return this.adapter.setLastSync(collection, date);
  }

  async clear(): Promise<void> {
    return this.adapter.clear();
  }
}

export function createDatabaseAdapter(type: 'realm' | 'indexeddb'): IDatabase {
  if (type === 'realm') {
    // TODO: Import & return RealmAdapter
    throw new Error('RealmAdapter not yet implemented');
  } else {
    // TODO: Import & return IndexedDBAdapter
    throw new Error('IndexedDBAdapter not yet implemented');
  }
}
