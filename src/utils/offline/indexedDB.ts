import { CachedEntity, QueuedRequest, SyncStatus, CacheStats } from './types';

const DB_NAME = 'SpecimenCollaborationDB';
const DB_VERSION = 1;

const STORES = {
  ENTITIES: 'entities',
  REQUESTS: 'requests',
  METADATA: 'metadata',
} as const;

class IndexedDBStorage {
  private db: IDBDatabase | null = null;
  private initPromise: Promise<void> | null = null;

  async init(): Promise<void> {
    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        if (!db.objectStoreNames.contains(STORES.ENTITIES)) {
          const entityStore = db.createObjectStore(STORES.ENTITIES, { keyPath: 'id' });
          entityStore.createIndex('entityType', 'entityType', { unique: false });
          entityStore.createIndex('syncStatus', 'syncStatus', { unique: false });
          entityStore.createIndex('lastModified', 'lastModified', { unique: false });
        }

        if (!db.objectStoreNames.contains(STORES.REQUESTS)) {
          const requestStore = db.createObjectStore(STORES.REQUESTS, { keyPath: 'id' });
          requestStore.createIndex('priority', 'priority', { unique: false });
          requestStore.createIndex('createdAt', 'createdAt', { unique: false });
        }

        if (!db.objectStoreNames.contains(STORES.METADATA)) {
          db.createObjectStore(STORES.METADATA, { keyPath: 'key' });
        }
      };
    });

    return this.initPromise;
  }

  private async ensureInitialized(): Promise<void> {
    if (!this.db) {
      await this.init();
    }
  }

  private async transaction<T>(
    storeName: string,
    mode: IDBTransactionMode,
    callback: (store: IDBObjectStore) => IDBRequest<T>
  ): Promise<T> {
    await this.ensureInitialized();
    
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(storeName, mode);
      const store = transaction.objectStore(storeName);
      const request = callback(store);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      transaction.onerror = () => reject(transaction.error);
    });
  }

  async saveEntity(entity: CachedEntity): Promise<void> {
    await this.transaction(STORES.ENTITIES, 'readwrite', (store) =>
      store.put(entity)
    );
  }

  async saveEntities(entities: CachedEntity[]): Promise<void> {
    await this.ensureInitialized();
    
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(STORES.ENTITIES, 'readwrite');
      const store = transaction.objectStore(STORES.ENTITIES);

      entities.forEach((entity) => store.put(entity));

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  }

  async getEntity(id: string): Promise<CachedEntity | undefined> {
    return this.transaction(STORES.ENTITIES, 'readonly', (store) =>
      store.get(id)
    );
  }

  async getEntitiesByType(entityType: CachedEntity['entityType']): Promise<CachedEntity[]> {
    await this.ensureInitialized();
    
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(STORES.ENTITIES, 'readonly');
      const store = transaction.objectStore(STORES.ENTITIES);
      const index = store.index('entityType');
      const request = index.getAll(entityType);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async getPendingEntities(): Promise<CachedEntity[]> {
    await this.ensureInitialized();
    
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(STORES.ENTITIES, 'readonly');
      const store = transaction.objectStore(STORES.ENTITIES);
      const index = store.index('syncStatus');
      const request = index.getAll(IDBKeyRange.only(SyncStatus.PENDING));

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async deleteEntity(id: string): Promise<void> {
    await this.transaction(STORES.ENTITIES, 'readwrite', (store) =>
      store.delete(id)
    );
  }

  async clearEntities(): Promise<void> {
    await this.transaction(STORES.ENTITIES, 'readwrite', (store) =>
      store.clear()
    );
  }

  async enqueueRequest(request: QueuedRequest): Promise<void> {
    await this.transaction(STORES.REQUESTS, 'readwrite', (store) =>
      store.put(request)
    );
  }

  async dequeueRequest(): Promise<QueuedRequest | undefined> {
    await this.ensureInitialized();
    
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(STORES.REQUESTS, 'readwrite');
      const store = transaction.objectStore(STORES.REQUESTS);
      const index = store.index('priority');
      const request = index.openCursor(null, 'prev');

      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor) {
          const value = cursor.value;
          cursor.delete();
          resolve(value);
        } else {
          resolve(undefined);
        }
      };
      request.onerror = () => reject(request.error);
    });
  }

  async getAllRequests(): Promise<QueuedRequest[]> {
    return this.transaction(STORES.REQUESTS, 'readonly', (store) =>
      store.getAll()
    );
  }

  async deleteRequest(id: string): Promise<void> {
    await this.transaction(STORES.REQUESTS, 'readwrite', (store) =>
      store.delete(id)
    );
  }

  async clearRequests(): Promise<void> {
    await this.transaction(STORES.REQUESTS, 'readwrite', (store) =>
      store.clear()
    );
  }

  async getStats(): Promise<CacheStats> {
    await this.ensureInitialized();

    const entities = await this.transaction<CachedEntity[]>(STORES.ENTITIES, 'readonly', (store) =>
      store.getAll()
    );

    const requests = await this.transaction<QueuedRequest[]>(STORES.REQUESTS, 'readonly', (store) =>
      store.getAll()
    );

    const totalItems = entities.length;
    const pendingItems = entities.filter((e) => e.syncStatus === SyncStatus.PENDING).length;
    const failedItems = entities.filter((e) => e.syncStatus === SyncStatus.FAILED).length;
    const cacheSize = new Blob([JSON.stringify(entities)]).size;

    return {
      totalItems,
      pendingItems,
      failedItems,
      cacheSize,
    };
  }

  async setMetadata(key: string, value: unknown): Promise<void> {
    await this.transaction(STORES.METADATA, 'readwrite', (store) =>
      store.put({ key, value })
    );
  }

  async getMetadata<T>(key: string): Promise<T | undefined> {
    const result = await this.transaction<{ key: string; value: T } | undefined>(
      STORES.METADATA,
      'readonly',
      (store) => store.get(key)
    );
    return result?.value;
  }

  close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
      this.initPromise = null;
    }
  }

  async clear(): Promise<void> {
    await this.clearEntities();
    await this.clearRequests();
  }
}

export const indexedDBStorage = new IndexedDBStorage();
export default indexedDBStorage;
