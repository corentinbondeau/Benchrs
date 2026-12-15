/**
 * @benchrs/data - Realm Adapter
 * Mobile-first local storage for iOS/Android
 */

import Realm from 'realm';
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

// Realm schema definitions
const UserSchema: Realm.ObjectSchema = {
  name: 'User',
  primaryKey: 'id',
  properties: {
    id: 'string',
    email: 'string',
    name: 'string',
    avatar_url: 'string?',
    created_at: 'date',
    updated_at: 'date',
  },
};

const TeamSchema: Realm.ObjectSchema = {
  name: 'Team',
  primaryKey: 'id',
  properties: {
    id: 'string',
    name: 'string',
    description: 'string?',
    sport_type: 'string',
    coach_id: 'string',
    created_at: 'date',
    updated_at: 'date',
  },
};

const EventSchema: Realm.ObjectSchema = {
  name: 'Event',
  primaryKey: 'id',
  properties: {
    id: 'string',
    team_id: 'string',
    title: 'string',
    type: 'string', // 'match' | 'training'
    event_date: 'date',
    location: 'string?',
    opponent: 'string?',
    score_us: 'int?',
    score_them: 'int?',
    status: 'string', // 'upcoming' | 'completed' | 'cancelled'
    created_at: 'date',
    updated_at: 'date',
  },
};

const TeamMemberSchema: Realm.ObjectSchema = {
  name: 'TeamMember',
  primaryKey: 'id',
  properties: {
    id: 'string',
    team_id: 'string',
    user_id: 'string',
    position: 'string?',
    shirt_number: 'int?',
    joined_at: 'date',
  },
};

const ChatMessageSchema: Realm.ObjectSchema = {
  name: 'ChatMessage',
  primaryKey: 'id',
  properties: {
    id: 'string',
    team_id: 'string',
    user_id: 'string',
    message: 'string',
    timestamp: 'date',
    read: 'bool',
  },
};

const SyncQueueSchema: Realm.ObjectSchema = {
  name: 'SyncQueue',
  properties: {
    id: 'string',
    entity: 'string',
    entityId: 'string',
    operation: 'string', // 'CREATE' | 'UPDATE' | 'DELETE'
    payload: 'string', // JSON stringified
    status: 'string', // 'pending' | 'syncing' | 'synced' | 'failed'
    timestamp: 'date',
    retries: 'int',
    error: 'string?',
  },
  primaryKey: 'id',
};

const SyncMetadataSchema: Realm.ObjectSchema = {
  name: 'SyncMetadata',
  primaryKey: 'key',
  properties: {
    key: 'string',
    value: 'string', // JSON stringified
  },
};

export class RealmAdapter implements IDatabase {
  private realm: Realm | null = null;

  async initialize(): Promise<void> {
    this.realm = await Realm.open({
      schema: [
        UserSchema,
        TeamSchema,
        EventSchema,
        TeamMemberSchema,
        ChatMessageSchema,
        SyncQueueSchema,
        SyncMetadataSchema,
      ],
      schemaVersion: 1,
    });
  }

  async get<T>(store: string, key: string | number): Promise<T | null> {
    if (!this.realm) throw new Error('Realm not initialized');

    const result = this.realm.objectForPrimaryKey(store, key);
    return result ? JSON.parse(JSON.stringify(result)) : null;
  }

  async getAll<T>(store: string): Promise<T[]> {
    if (!this.realm) throw new Error('Realm not initialized');

    const results = this.realm.objects(store);
    return JSON.parse(JSON.stringify(Array.from(results)));
  }

  async put<T>(store: string, value: T & { id: string }): Promise<void> {
    if (!this.realm) throw new Error('Realm not initialized');

    this.realm.write(() => {
      this.realm!.create(store, value, Realm.UpdateMode.All);
    });
  }

  async delete(store: string, key: string | number): Promise<void> {
    if (!this.realm) throw new Error('Realm not initialized');

    const obj = this.realm.objectForPrimaryKey(store, key);
    if (obj) {
      this.realm.write(() => {
        this.realm!.delete(obj);
      });
    }
  }

  async clear(store: string): Promise<void> {
    if (!this.realm) throw new Error('Realm not initialized');

    const all = this.realm.objects(store);
    this.realm.write(() => {
      this.realm!.delete(all);
    });
  }

  async query<T>(
    store: string,
    index?: string,
    value?: any
  ): Promise<T[]> {
    if (!this.realm) throw new Error('Realm not initialized');

    let results: Realm.Results<any>;

    if (index && value !== undefined) {
      results = this.realm.objects(store).filtered(`${index} = $0`, value);
    } else {
      results = this.realm.objects(store);
    }

    return JSON.parse(JSON.stringify(Array.from(results)));
  }

  async transaction<T>(
    stores: string[],
    callback: (tx: any) => Promise<T>
  ): Promise<T> {
    if (!this.realm) throw new Error('Realm not initialized');

    return new Promise((resolve, reject) => {
      this.realm!.write(() => {
        callback(this.realm).then(resolve).catch(reject);
      });
    });
  }

  async clearAll(): Promise<void> {
    if (!this.realm) throw new Error('Realm not initialized');

    this.realm.write(() => {
      this.realm!.deleteAll();
    });
  }

  async close(): Promise<void> {
    if (this.realm) {
      this.realm.close();
      this.realm = null;
    }
  }
}

// Singleton instance
let realmInstance: RealmAdapter | null = null;

export async function getRealmAdapter(): Promise<RealmAdapter> {
  if (!realmInstance) {
    realmInstance = new RealmAdapter();
    await realmInstance.initialize();
  }
  return realmInstance;
}
