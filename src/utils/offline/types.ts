import { Specimen, Annotation, FileItem } from '@shared/types';

export enum SyncStatus {
  SYNCED = 'synced',
  PENDING = 'pending',
  CONFLICT = 'conflict',
  FAILED = 'failed',
}

export enum NetworkStatus {
  ONLINE = 'online',
  OFFLINE = 'offline',
  WEAK = 'weak',
}

export interface CachedEntity {
  id: string;
  entityType: 'specimen' | 'annotation' | 'file' | 'user';
  data: unknown;
  syncStatus: SyncStatus;
  lastModified: number;
  lastSynced?: number;
  version: number;
  isDeleted?: boolean;
}

export interface QueuedRequest {
  id: string;
  type: 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  endpoint: string;
  payload: unknown;
  retries: number;
  maxRetries: number;
  createdAt: number;
  lastAttempt?: number;
  priority: number;
}

export interface SyncState {
  isOnline: boolean;
  networkStatus: NetworkStatus;
  isSyncing: boolean;
  lastSyncTime?: number;
  pendingCount: number;
  failedCount: number;
  syncError?: string;
}

export interface SyncConflict {
  localEntity: CachedEntity;
  remoteData: unknown;
  resolved: boolean;
  resolution?: 'local' | 'remote' | 'merge';
}

export interface OfflineConfig {
  maxRetries: number;
  retryDelay: number;
  syncInterval: number;
  maxCacheSize: number;
  cacheTTL: number;
}

export interface CacheStats {
  totalItems: number;
  pendingItems: number;
  failedItems: number;
  cacheSize: number;
}
