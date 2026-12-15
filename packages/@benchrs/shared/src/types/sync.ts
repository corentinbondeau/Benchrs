/**
 * Sync & Local Database Types
 */

export interface SyncMetadata {
  id: string;
  user_id: string;
  team_id?: string;
  club_id?: string;
  last_sync: Date;
  device_id: string;
  app_version: string;
  account_type: 'club' | 'team';
  created_at: Date;
  updated_at: Date;
}

export interface SyncQueue {
  id: string;
  user_id: string;
  entity_type: string;
  entity_id: string;
  operation: 'create' | 'update' | 'delete';
  payload: Record<string, unknown>;
  status: 'pending' | 'synced' | 'failed';
  error?: string;
  retry_count: number;
  created_at: Date;
  synced_at?: Date;
}

export interface LocalCacheEntry {
  id: string;
  key: string;
  entity_type: string;
  data: Record<string, unknown>;
  expires_at: Date;
  created_at: Date;
}

export interface RealmObject {
  id: string;
  _syncedAt?: Date;
  _dirty?: boolean;
  _deleted?: boolean;
}

export interface IndexedDBEntry {
  id: string;
  _syncedAt?: Date;
  _pending?: boolean;
  _version?: number;
}

export interface ConflictResolution {
  entity_type: string;
  entity_id: string;
  local_version: Record<string, unknown>;
  remote_version: Record<string, unknown>;
  resolution_strategy: 'local' | 'remote' | 'merge';
  resolved_at: Date;
}

export interface OfflineCapability {
  entity_type: string;
  supported: boolean;
  cache_duration_hours: number;
  sync_on_restore: boolean;
  queue_mutations: boolean;
}

export interface SyncStatus {
  is_syncing: boolean;
  last_sync_time?: Date;
  pending_items: number;
  failed_items: number;
  total_synced: number;
  errors?: string[];
}
