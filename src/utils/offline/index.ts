export * from './types';
export { indexedDBStorage } from './indexedDB';
export { networkMonitor } from './networkMonitor';
export { requestQueue } from './requestQueue';
export { syncManager } from './syncManager';

import { networkMonitor } from './networkMonitor';
import { syncManager } from './syncManager';
import { indexedDBStorage } from './indexedDB';

export const initOfflineSystem = async (): Promise<void> => {
  try {
    await indexedDBStorage.init();
    networkMonitor.init();
    syncManager.init();
    console.log('Offline system initialized successfully');
  } catch (error) {
    console.error('Failed to initialize offline system:', error);
  }
};

export const destroyOfflineSystem = (): void => {
  networkMonitor.destroy();
  syncManager.destroy();
  indexedDBStorage.close();
};
