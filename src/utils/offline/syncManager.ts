import { CachedEntity, SyncStatus, SyncState, NetworkStatus } from './types';
import { indexedDBStorage } from './indexedDB';
import { networkMonitor } from './networkMonitor';
import { specimenAPI, annotationAPI, fileAPI } from '@/services/api';
import { Specimen, Annotation, FileItem } from '@shared/types';

type SyncCallback = (state: SyncState) => void;

class SyncManager {
  private listeners: Set<SyncCallback> = new Set();
  private state: SyncState = {
    isOnline: true,
    networkStatus: NetworkStatus.ONLINE,
    isSyncing: false,
    pendingCount: 0,
    failedCount: 0,
  };
  private syncTimer: number | null = null;
  private syncInterval: number = 30000;

  init(): void {
    networkMonitor.subscribe(this.handleNetworkChange.bind(this));
    this.startAutoSync();
    this.updatePendingCount();
  }

  private async handleNetworkChange(status: NetworkStatus): Promise<void> {
    const wasOffline = !this.state.isOnline;
    const isNowOnline = status !== NetworkStatus.OFFLINE;

    this.updateState({
      networkStatus: status,
      isOnline: isNowOnline,
    });

    if (wasOffline && isNowOnline) {
      this.syncAll();
    }
  }

  private startAutoSync(): void {
    this.syncTimer = window.setInterval(() => {
      if (this.state.isOnline && !this.state.isSyncing) {
        this.syncAll();
      }
    }, this.syncInterval);
  }

  private async updatePendingCount(): Promise<void> {
    const pending = await indexedDBStorage.getPendingEntities();
    this.updateState({
      pendingCount: pending.length,
      failedCount: pending.filter((e) => e.syncStatus === SyncStatus.FAILED).length,
    });
  }

  private updateState(partial: Partial<SyncState>): void {
    this.state = { ...this.state, ...partial };
    this.notifyListeners();
  }

  private notifyListeners(): void {
    this.listeners.forEach((callback) => callback(this.state));
  }

  async syncAll(): Promise<void> {
    if (this.state.isSyncing || !this.state.isOnline) return;

    this.updateState({ isSyncing: true, syncError: undefined });

    try {
      await this.syncPendingEntities();
      await this.pullRemoteChanges();

      this.updateState({
        lastSyncTime: Date.now(),
        isSyncing: false,
      });
    } catch (error) {
      this.updateState({
        isSyncing: false,
        syncError: (error as Error).message,
      });
    } finally {
      await this.updatePendingCount();
    }
  }

  private async syncPendingEntities(): Promise<void> {
    const pendingEntities = await indexedDBStorage.getPendingEntities();

    for (const entity of pendingEntities) {
      try {
        await this.syncEntity(entity);
        entity.syncStatus = SyncStatus.SYNCED;
        entity.lastSynced = Date.now();
        await indexedDBStorage.saveEntity(entity);
      } catch (error) {
        entity.syncStatus = SyncStatus.FAILED;
        await indexedDBStorage.saveEntity(entity);
        console.error(`Failed to sync entity ${entity.id}:`, error);
      }
    }
  }

  private async syncEntity(entity: CachedEntity): Promise<void> {
    switch (entity.entityType) {
      case 'specimen':
        await this.syncSpecimen(entity);
        break;
      case 'annotation':
        await this.syncAnnotation(entity);
        break;
      case 'file':
        await this.syncFile(entity);
        break;
    }
  }

  private async syncSpecimen(entity: CachedEntity): Promise<void> {
    const specimen = entity.data as Specimen;

    if (entity.isDeleted) {
      await specimenAPI.deleteSpecimen(entity.id);
      await indexedDBStorage.deleteEntity(entity.id);
      return;
    }

    if (entity.version === 1) {
      await specimenAPI.createSpecimen(specimen as any);
    } else {
      await specimenAPI.updateSpecimen(entity.id, specimen);
    }
  }

  private async syncAnnotation(entity: CachedEntity): Promise<void> {
    const annotation = entity.data as Annotation;

    if (entity.isDeleted) {
      await annotationAPI.updateAnnotationStatus(entity.id, 'closed');
      return;
    }

    if (entity.version === 1) {
      await annotationAPI.createAnnotation(annotation.specimenId, annotation);
    }
  }

  private async syncFile(entity: CachedEntity): Promise<void> {
    const file = entity.data as FileItem;

    if (entity.isDeleted) {
      await fileAPI.deleteFile(entity.id);
      return;
    }
  }

  private async pullRemoteChanges(): Promise<void> {
    try {
      const response = await specimenAPI.getSpecimens({
        pageSize: 100,
      });

      const cachedEntities: CachedEntity[] = response.items.map((specimen: Specimen) => ({
        id: specimen.id,
        entityType: 'specimen',
        data: specimen,
        syncStatus: SyncStatus.SYNCED,
        lastModified: new Date(specimen.updatedAt).getTime(),
        lastSynced: Date.now(),
        version: specimen.version,
      }));

      await indexedDBStorage.saveEntities(cachedEntities);
      await indexedDBStorage.setMetadata('lastSync', Date.now());
    } catch (error) {
      console.error('Failed to pull remote changes:', error);
    }
  }

  async cacheSpecimen(specimen: Specimen): Promise<void> {
    const entity: CachedEntity = {
      id: specimen.id,
      entityType: 'specimen',
      data: specimen,
      syncStatus: SyncStatus.SYNCED,
      lastModified: new Date(specimen.updatedAt).getTime(),
      lastSynced: Date.now(),
      version: specimen.version,
    };
    await indexedDBStorage.saveEntity(entity);
  }

  async queueSpecimenForSync(specimen: Specimen, isNew: boolean = false): Promise<void> {
    const entity: CachedEntity = {
      id: specimen.id,
      entityType: 'specimen',
      data: specimen,
      syncStatus: SyncStatus.PENDING,
      lastModified: Date.now(),
      version: isNew ? 1 : specimen.version + 1,
    };
    await indexedDBStorage.saveEntity(entity);
    await this.updatePendingCount();

    if (this.state.isOnline) {
      this.syncAll();
    }
  }

  async queueAnnotationForSync(annotation: Annotation, isNew: boolean = false): Promise<void> {
    const entity: CachedEntity = {
      id: annotation.id,
      entityType: 'annotation',
      data: annotation,
      syncStatus: SyncStatus.PENDING,
      lastModified: Date.now(),
      version: isNew ? 1 : 2,
    };
    await indexedDBStorage.saveEntity(entity);
    await this.updatePendingCount();

    if (this.state.isOnline) {
      this.syncAll();
    }
  }

  async getCachedSpecimen(id: string): Promise<Specimen | undefined> {
    const entity = await indexedDBStorage.getEntity(id);
    return entity?.data as Specimen | undefined;
  }

  async getCachedSpecimens(): Promise<Specimen[]> {
    const entities = await indexedDBStorage.getEntitiesByType('specimen');
    return entities.map((e) => e.data as Specimen);
  }

  subscribe(callback: SyncCallback): () => void {
    this.listeners.add(callback);
    callback(this.state);
    return () => this.listeners.delete(callback);
  }

  getState(): SyncState {
    return this.state;
  }

  async forceSync(): Promise<void> {
    await this.syncAll();
  }

  async getCacheStats() {
    return await indexedDBStorage.getStats();
  }

  async clearCache(): Promise<void> {
    await indexedDBStorage.clear();
    await this.updatePendingCount();
  }

  destroy(): void {
    if (this.syncTimer) {
      clearInterval(this.syncTimer);
      this.syncTimer = null;
    }
    this.listeners.clear();
  }
}

export const syncManager = new SyncManager();
export default syncManager;
