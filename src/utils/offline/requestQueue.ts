import axios, { AxiosRequestConfig, AxiosResponse } from 'axios';
import { QueuedRequest, OfflineConfig } from './types';
import { indexedDBStorage } from './indexedDB';
import { networkMonitor } from './networkMonitor';

const DEFAULT_CONFIG: OfflineConfig = {
  maxRetries: 5,
  retryDelay: 1000,
  syncInterval: 5000,
  maxCacheSize: 50 * 1024 * 1024,
  cacheTTL: 7 * 24 * 60 * 60 * 1000,
};

type RequestCallback<T> = {
  resolve: (value: AxiosResponse<T>) => void;
  reject: (reason: unknown) => void;
};

class RequestQueue {
  private config: OfflineConfig = DEFAULT_CONFIG;
  private processing: boolean = false;
  private syncTimer: number | null = null;
  private pendingCallbacks: Map<string, RequestCallback<unknown>> = new Map();
  private axiosInstance: typeof axios | null = null;

  init(axiosInstance: typeof axios, config?: Partial<OfflineConfig>): void {
    this.axiosInstance = axiosInstance;
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.startSyncLoop();
  }

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private calculateDelay(retryCount: number): number {
    return this.config.retryDelay * Math.pow(2, retryCount);
  }

  async enqueue<T>(
    config: AxiosRequestConfig,
    priority: number = 1
  ): Promise<AxiosResponse<T>> {
    if (!this.axiosInstance) {
      throw new Error('RequestQueue not initialized');
    }

    if (networkMonitor.isOnline() && !networkMonitor.isWeakNetwork()) {
      try {
        return await this.axiosInstance(config);
      } catch (error) {
        if (this.shouldQueue(error)) {
          return this.queueRequest<T>(config, priority);
        }
        throw error;
      }
    }

    return this.queueRequest<T>(config, priority);
  }

  private shouldQueue(error: unknown): boolean {
    if (!axios.isAxiosError(error)) return false;

    const status = error.response?.status;
    const code = error.code;

    if (code === 'ECONNABORTED' || code === 'ERR_NETWORK') return true;
    if (status === 408 || status === 429 || (status && status >= 500)) return true;

    return false;
  }

  private async queueRequest<T>(
    config: AxiosRequestConfig,
    priority: number
  ): Promise<AxiosResponse<T>> {
    const requestId = this.generateId();

    const queuedRequest: QueuedRequest = {
      id: requestId,
      type: (config.method?.toUpperCase() as QueuedRequest['type']) || 'POST',
      endpoint: config.url || '',
      payload: config.data,
      retries: 0,
      maxRetries: this.config.maxRetries,
      createdAt: Date.now(),
      priority,
    };

    await indexedDBStorage.enqueueRequest(queuedRequest);

    return new Promise<AxiosResponse<T>>((resolve, reject) => {
      this.pendingCallbacks.set(requestId, {
        resolve: resolve as (value: AxiosResponse<unknown>) => void,
        reject,
      });
    });
  }

  private async processQueue(): Promise<void> {
    if (this.processing || !networkMonitor.isOnline()) return;

    this.processing = true;

    try {
      let request: QueuedRequest | undefined;
      while ((request = await indexedDBStorage.dequeueRequest())) {
        try {
          await this.processRequest(request);
        } catch (error) {
          await this.handleFailedRequest(request, error);
        }
      }
    } finally {
      this.processing = false;
    }
  }

  private async processRequest(request: QueuedRequest): Promise<void> {
    if (!this.axiosInstance) return;

    const config: AxiosRequestConfig = {
      method: request.type,
      url: request.endpoint,
      data: request.payload,
    };

    const response = await this.axiosInstance(config);

    const callback = this.pendingCallbacks.get(request.id);
    if (callback) {
      callback.resolve(response);
      this.pendingCallbacks.delete(request.id);
    }
  }

  private async handleFailedRequest(request: QueuedRequest, error: unknown): Promise<void> {
    request.retries++;
    request.lastAttempt = Date.now();

    if (request.retries < request.maxRetries) {
      await indexedDBStorage.enqueueRequest(request);

      const delay = this.calculateDelay(request.retries);
      setTimeout(() => this.processQueue(), delay);
    } else {
      const callback = this.pendingCallbacks.get(request.id);
      if (callback) {
        callback.reject(error);
        this.pendingCallbacks.delete(request.id);
      }

      await indexedDBStorage.deleteRequest(request.id);
    }
  }

  private startSyncLoop(): void {
    this.syncTimer = window.setInterval(() => {
      if (networkMonitor.isOnline()) {
        this.processQueue();
      }
    }, this.config.syncInterval);
  }

  async getPendingCount(): Promise<number> {
    const requests = await indexedDBStorage.getAllRequests();
    return requests.length;
  }

  async retryAll(): Promise<void> {
    await this.processQueue();
  }

  async clear(): Promise<void> {
    await indexedDBStorage.clearRequests();
    this.pendingCallbacks.forEach((callback) => {
      callback.reject(new Error('Request cancelled'));
    });
    this.pendingCallbacks.clear();
  }

  destroy(): void {
    if (this.syncTimer) {
      clearInterval(this.syncTimer);
      this.syncTimer = null;
    }
    this.pendingCallbacks.clear();
  }
}

export const requestQueue = new RequestQueue();
export default requestQueue;
