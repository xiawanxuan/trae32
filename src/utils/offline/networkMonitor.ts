import { NetworkStatus } from './types';

type NetworkStatusCallback = (status: NetworkStatus) => void;

class NetworkMonitor {
  private listeners: Set<NetworkStatusCallback> = new Set();
  private currentStatus: NetworkStatus = NetworkStatus.ONLINE;
  private rttMeasurements: number[] = [];
  private measureInterval: number | null = null;
  private pingEndpoint: string = '/api/health';

  init(): void {
    if (typeof window === 'undefined') return;

    this.currentStatus = this.getInitialStatus();

    window.addEventListener('online', this.handleOnline.bind(this));
    window.addEventListener('offline', this.handleOffline.bind(this));

    this.startRttMeasurement();
  }

  private getInitialStatus(): NetworkStatus {
    if (!navigator.onLine) {
      return NetworkStatus.OFFLINE;
    }
    
    if ('connection' in navigator) {
      const connection = (navigator as any).connection;
      if (connection) {
        const effectiveType = connection.effectiveType;
        if (effectiveType === 'slow-2g' || effectiveType === '2g') {
          return NetworkStatus.WEAK;
        }
      }
    }
    
    return NetworkStatus.ONLINE;
  }

  private handleOnline(): void {
    this.measureNetworkQuality();
  }

  private handleOffline(): void {
    this.updateStatus(NetworkStatus.OFFLINE);
  }

  private startRttMeasurement(): void {
    this.measureNetworkQuality();
    
    this.measureInterval = window.setInterval(() => {
      if (this.currentStatus !== NetworkStatus.OFFLINE) {
        this.measureNetworkQuality();
      }
    }, 10000);
  }

  private async measureNetworkQuality(): Promise<void> {
    const startTime = Date.now();
    
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);
      
      const response = await fetch(this.pingEndpoint, {
        method: 'HEAD',
        signal: controller.signal,
        cache: 'no-store',
      });
      
      clearTimeout(timeoutId);
      
      const rtt = Date.now() - startTime;
      this.rttMeasurements.push(rtt);
      if (this.rttMeasurements.length > 5) {
        this.rttMeasurements.shift();
      }
      
      const avgRtt = this.rttMeasurements.reduce((a, b) => a + b, 0) / this.rttMeasurements.length;
      
      if (avgRtt > 2000) {
        this.updateStatus(NetworkStatus.WEAK);
      } else {
        this.updateStatus(NetworkStatus.ONLINE);
      }
    } catch (error) {
      if ((error as Error).name === 'AbortError') {
        this.updateStatus(NetworkStatus.WEAK);
      } else {
        this.updateStatus(NetworkStatus.OFFLINE);
      }
    }
  }

  private updateStatus(status: NetworkStatus): void {
    if (this.currentStatus !== status) {
      this.currentStatus = status;
      this.notifyListeners();
    }
  }

  private notifyListeners(): void {
    this.listeners.forEach((callback) => {
      callback(this.currentStatus);
    });
  }

  subscribe(callback: NetworkStatusCallback): () => void {
    this.listeners.add(callback);
    callback(this.currentStatus);
    
    return () => {
      this.listeners.delete(callback);
    };
  }

  getStatus(): NetworkStatus {
    return this.currentStatus;
  }

  isOnline(): boolean {
    return this.currentStatus !== NetworkStatus.OFFLINE;
  }

  isWeakNetwork(): boolean {
    return this.currentStatus === NetworkStatus.WEAK;
  }

  getAverageRtt(): number | null {
    if (this.rttMeasurements.length === 0) return null;
    return this.rttMeasurements.reduce((a, b) => a + b, 0) / this.rttMeasurements.length;
  }

  destroy(): void {
    if (typeof window === 'undefined') return;

    window.removeEventListener('online', this.handleOnline.bind(this));
    window.removeEventListener('offline', this.handleOffline.bind(this));
    
    if (this.measureInterval) {
      clearInterval(this.measureInterval);
      this.measureInterval = null;
    }
    
    this.listeners.clear();
  }
}

export const networkMonitor = new NetworkMonitor();
export default networkMonitor;
