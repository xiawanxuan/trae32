import { create } from 'zustand';
import { Specimen, Annotation, FileItem, OnlineUser } from '@shared/types';
import { specimenAPI, annotationAPI, fileAPI } from '@/services/api';
import socketService from '@/services/socket';
import { syncManager, networkMonitor, SyncState, CacheStats, NetworkStatus } from '@/utils/offline';

interface AppState {
  specimens: Specimen[];
  specimensTotal: number;
  specimensLoading: boolean;
  
  currentSpecimen: Specimen | null;
  currentSpecimenLoading: boolean;
  
  currentSpecimenId: string | null;
  activeRequestId: string | null;
  
  annotations: Annotation[];
  annotationsLoading: boolean;
  
  files: FileItem[];
  filesTotal: number;
  filesLoading: boolean;
  
  onlineUsers: OnlineUser[];
  
  dashboardStats: {
    total: number;
    draft: number;
    pending: number;
    approved: number;
    archived: number;
    annotations: number;
    files: number;
    recent: Specimen[];
  } | null;
  
  sidebarCollapsed: boolean;
  
  abortControllers: Map<string, AbortController>;
  
  syncState: SyncState;
  cacheStats: CacheStats | null;
  
  fetchDashboardStats: () => Promise<void>;
  fetchSpecimens: (params?: any) => Promise<void>;
  fetchSpecimen: (id: string) => Promise<Specimen>;
  clearCurrentSpecimen: () => void;
  cancelPendingRequests: () => void;
  createSpecimen: (data: any) => Promise<Specimen>;
  updateSpecimen: (id: string, data: any) => Promise<Specimen>;
  updateSpecimenStatus: (id: string, status: Specimen['status']) => Promise<Specimen>;
  deleteSpecimen: (id: string) => Promise<void>;
  
  fetchAnnotations: (specimenId: string) => Promise<void>;
  createAnnotation: (specimenId: string, data: any) => Promise<Annotation>;
  addReply: (annotationId: string, data: any) => Promise<Annotation>;
  updateAnnotationStatus: (annotationId: string, status: any) => Promise<Annotation>;
  
  fetchFiles: (params?: any) => Promise<void>;
  uploadFile: (file: File, specimenId?: string, onProgress?: (percent: number) => void) => Promise<FileItem>;
  deleteFile: (id: string) => Promise<void>;
  
  setOnlineUsers: (users: OnlineUser[]) => void;
  addOnlineUser: (user: OnlineUser) => void;
  removeOnlineUser: (userId: string) => void;
  
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  
  initSocketListeners: () => () => void;
  initOfflineSystem: () => void;
  forceSync: () => Promise<void>;
  clearOfflineCache: () => Promise<void>;
  refreshCacheStats: () => Promise<void>;
}

const generateRequestId = () => Math.random().toString(36).substring(2, 15);

export const useAppStore = create<AppState>((set, get) => ({
  specimens: [],
  specimensTotal: 0,
  specimensLoading: false,
  
  currentSpecimen: null,
  currentSpecimenLoading: false,
  
  currentSpecimenId: null,
  activeRequestId: null,
  
  annotations: [],
  annotationsLoading: false,
  
  files: [],
  filesTotal: 0,
  filesLoading: false,
  
  onlineUsers: [],
  
  dashboardStats: null,
  
  sidebarCollapsed: false,
  
  abortControllers: new Map(),
  
  syncState: {
    isOnline: true,
    networkStatus: NetworkStatus.ONLINE,
    isSyncing: false,
    pendingCount: 0,
    failedCount: 0,
  },
  cacheStats: null,

  fetchDashboardStats: async () => {
    try {
      const stats = await specimenAPI.getDashboardStats();
      set({ dashboardStats: stats });
    } catch (error) {
      console.error('Fetch dashboard stats error:', error);
    }
  },

  fetchSpecimens: async (params = {}) => {
    set({ specimensLoading: true });
    try {
      const response = await specimenAPI.getSpecimens(params);
      set({
        specimens: response.items,
        specimensTotal: response.total,
        specimensLoading: false,
      });
      
      response.items.forEach((specimen: Specimen) => {
        syncManager.cacheSpecimen(specimen);
      });
    } catch (error) {
      if (networkMonitor.getStatus() === 'offline') {
        const cachedSpecimens = await syncManager.getCachedSpecimens();
        set({
          specimens: cachedSpecimens,
          specimensTotal: cachedSpecimens.length,
          specimensLoading: false,
        });
      } else {
        console.error('Fetch specimens error:', error);
        set({ specimensLoading: false });
      }
    }
  },

  fetchSpecimen: async (id: string) => {
    const requestId = generateRequestId();
    
    set({ 
      currentSpecimenLoading: true, 
      currentSpecimenId: id,
      activeRequestId: requestId 
    });
    
    try {
      const specimen = await specimenAPI.getSpecimen(id);
      
      if (get().activeRequestId !== requestId) {
        return specimen;
      }
      
      if (get().currentSpecimenId !== id) {
        return specimen;
      }
      
      set({ currentSpecimen: specimen, currentSpecimenLoading: false });
      syncManager.cacheSpecimen(specimen);
      return specimen;
    } catch (error) {
      if (networkMonitor.getStatus() === 'offline') {
        const cachedSpecimen = await syncManager.getCachedSpecimen(id);
        if (cachedSpecimen) {
          if (get().activeRequestId === requestId && get().currentSpecimenId === id) {
            set({ currentSpecimen: cachedSpecimen, currentSpecimenLoading: false });
          }
          return cachedSpecimen;
        }
      }
      
      if (get().activeRequestId === requestId) {
        set({ currentSpecimenLoading: false });
      }
      console.error('Fetch specimen error:', error);
      throw error;
    }
  },

  clearCurrentSpecimen: () => {
    get().cancelPendingRequests();
    socketService.clearCurrentRoom();
    set({ 
      currentSpecimen: null, 
      currentSpecimenId: null,
      activeRequestId: null,
      annotations: [],
      files: []
    });
  },

  cancelPendingRequests: () => {
    const { abortControllers } = get();
    abortControllers.forEach(controller => controller.abort());
    abortControllers.clear();
    set({ activeRequestId: null });
  },

  createSpecimen: async (data: any) => {
    const tempId = generateRequestId();
    const tempSpecimen: Specimen = {
      id: tempId,
      specimenNo: data.specimenNo,
      name: data.name,
      scientificName: data.scientificName,
      category: data.category,
      collectionDate: data.collectionDate,
      collectionLocation: data.collectionLocation,
      collector: data.collector,
      identifier: data.identifier,
      identificationDate: data.identificationDate,
      description: data.description,
      status: 'draft',
      files: [],
      annotations: [],
      createdBy: 'local',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      version: 1,
    };
    
    set((state) => ({
      specimens: [tempSpecimen, ...state.specimens],
    }));
    
    try {
      const specimen = await specimenAPI.createSpecimen(data);
      set((state) => ({
        specimens: state.specimens.map((s) => (s.id === tempId ? specimen : s)),
      }));
      syncManager.cacheSpecimen(specimen);
      return specimen;
    } catch (error) {
      if (networkMonitor.getStatus() === 'offline') {
        await syncManager.queueSpecimenForSync(tempSpecimen, true);
        return tempSpecimen;
      }
      set((state) => ({
        specimens: state.specimens.filter((s) => s.id !== tempId),
      }));
      throw error;
    }
  },

  updateSpecimen: async (id: string, data: any) => {
    try {
      const specimen = await specimenAPI.updateSpecimen(id, data);
      set((state) => ({
        specimens: state.specimens.map((s) => (s.id === id ? specimen : s)),
        currentSpecimen: state.currentSpecimen?.id === id ? specimen : state.currentSpecimen,
      }));
      syncManager.cacheSpecimen(specimen);
      return specimen;
    } catch (error) {
      if (networkMonitor.getStatus() === 'offline') {
        const currentSpecimen = get().currentSpecimen;
        if (currentSpecimen && currentSpecimen.id === id) {
          const updatedSpecimen = { ...currentSpecimen, ...data, updatedAt: new Date().toISOString() };
          set((state) => ({
            specimens: state.specimens.map((s) => (s.id === id ? updatedSpecimen : s)),
            currentSpecimen: updatedSpecimen,
          }));
          await syncManager.queueSpecimenForSync(updatedSpecimen, false);
          return updatedSpecimen;
        }
      }
      throw error;
    }
  },

  updateSpecimenStatus: async (id: string, status: Specimen['status']) => {
    const specimen = await specimenAPI.updateSpecimenStatus(id, status);
    set((state) => ({
      specimens: state.specimens.map((s) => (s.id === id ? specimen : s)),
      currentSpecimen: state.currentSpecimen?.id === id ? specimen : state.currentSpecimen,
    }));
    return specimen;
  },

  deleteSpecimen: async (id: string) => {
    await specimenAPI.deleteSpecimen(id);
    set((state) => ({
      specimens: state.specimens.filter((s) => s.id !== id),
      currentSpecimen: state.currentSpecimen?.id === id ? null : state.currentSpecimen,
    }));
  },

  fetchAnnotations: async (specimenId: string) => {
    const requestId = generateRequestId();
    
    set({ annotationsLoading: true, activeRequestId: requestId });
    
    try {
      const annotations = await annotationAPI.getAnnotationsBySpecimen(specimenId);
      
      if (get().activeRequestId !== requestId) {
        return;
      }
      
      if (get().currentSpecimenId !== specimenId) {
        return;
      }
      
      set({ annotations, annotationsLoading: false });
    } catch (error) {
      if (get().activeRequestId === requestId) {
        set({ annotationsLoading: false });
      }
      console.error('Fetch annotations error:', error);
    }
  },

  createAnnotation: async (specimenId: string, data: any) => {
    const tempId = generateRequestId();
    const tempAnnotation: Annotation = {
      id: tempId,
      specimenId,
      content: data.content,
      fieldName: data.fieldName,
      selectedText: data.selectedText,
      startOffset: data.startOffset,
      endOffset: data.endOffset,
      priority: 'medium',
      status: 'open',
      author: {
        id: 'local',
        username: 'local',
        email: '',
        role: 'researcher',
        name: '本地用户',
        status: 'active',
        createdAt: '',
        updatedAt: '',
      },
      createdBy: {
        id: 'local',
        username: 'local',
        email: '',
        role: 'researcher',
        name: '本地用户',
        status: 'active',
        createdAt: '',
        updatedAt: '',
      },
      replies: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    set((state) => ({
      annotations: [tempAnnotation, ...state.annotations],
    }));
    
    try {
      const annotation = await annotationAPI.createAnnotation(specimenId, data);
      set((state) => ({
        annotations: state.annotations.map((a) => (a.id === tempId ? annotation : a)),
      }));
      
      if (socketService.isConnected()) {
        socketService.sendNewAnnotation({ specimenId, annotation });
      }
      
      return annotation;
    } catch (error) {
      if (networkMonitor.getStatus() === 'offline') {
        await syncManager.queueAnnotationForSync(tempAnnotation, true);
        return tempAnnotation;
      }
      set((state) => ({
        annotations: state.annotations.filter((a) => a.id !== tempId),
      }));
      throw error;
    }
  },

  addReply: async (annotationId: string, data: any) => {
    const annotation = await annotationAPI.addReply(annotationId, data);
    set((state) => ({
      annotations: state.annotations.map((a) => (a.id === annotationId ? annotation : a)),
    }));
    
    const specimen = get().currentSpecimen;
    if (specimen && socketService.isConnected()) {
      socketService.sendNewReply({ specimenId: specimen.id, annotationId, reply: data });
    }
    
    return annotation;
  },

  updateAnnotationStatus: async (annotationId: string, status: any) => {
    const annotation = await annotationAPI.updateAnnotationStatus(annotationId, status);
    set((state) => ({
      annotations: state.annotations.map((a) => (a.id === annotationId ? annotation : a)),
    }));
    
    const specimen = get().currentSpecimen;
    if (specimen && socketService.isConnected()) {
      socketService.sendUpdateAnnotation({ specimenId: specimen.id, annotation });
    }
    
    return annotation;
  },

  fetchFiles: async (params = {}) => {
    set({ filesLoading: true });
    try {
      const response = await fileAPI.getFiles(params);
      set({
        files: response.items,
        filesTotal: response.total,
        filesLoading: false,
      });
    } catch (error) {
      console.error('Fetch files error:', error);
      set({ filesLoading: false });
    }
  },

  uploadFile: async (file: File, specimenId?: string, onProgress?: (percent: number) => void) => {
    const fileItem = await fileAPI.uploadFile(file, specimenId, onProgress);
    set((state) => ({
      files: [fileItem, ...state.files],
    }));
    return fileItem;
  },

  deleteFile: async (id: string) => {
    await fileAPI.deleteFile(id);
    set((state) => ({
      files: state.files.filter((f) => f.id !== id),
    }));
  },

  setOnlineUsers: (users: OnlineUser[]) => set({ onlineUsers: users }),
  addOnlineUser: (user: OnlineUser) =>
    set((state) => ({
      onlineUsers: state.onlineUsers.some((u) => u.userId === user.userId)
        ? state.onlineUsers
        : [...state.onlineUsers, user],
    })),
  removeOnlineUser: (userId: string) =>
    set((state) => ({
      onlineUsers: state.onlineUsers.filter((u) => u.userId !== userId),
    })),

  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setSidebarCollapsed: (collapsed: boolean) => set({ sidebarCollapsed: collapsed }),

  initSocketListeners: () => {
    const unregisterFns: (() => void)[] = [];

    unregisterFns.push(
      socketService.onAnnotationCreated((annotation) => {
        const currentSpecimenId = get().currentSpecimenId;
        if (annotation.specimenId !== currentSpecimenId) {
          return;
        }
        set((state) => {
          const exists = state.annotations.some((a) => a.id === annotation.id);
          if (exists) return {};
          return { annotations: [annotation, ...state.annotations] };
        });
      })
    );

    unregisterFns.push(
      socketService.onAnnotationUpdated((annotation) => {
        const currentSpecimenId = get().currentSpecimenId;
        if (annotation.specimenId !== currentSpecimenId) {
          return;
        }
        set((state) => ({
          annotations: state.annotations.map((a) =>
            a.id === annotation.id ? annotation : a
          ),
        }));
      })
    );

    unregisterFns.push(
      socketService.onAnnotationReply((annotation) => {
        const currentSpecimenId = get().currentSpecimenId;
        if (annotation.specimenId !== currentSpecimenId) {
          return;
        }
        set((state) => ({
          annotations: state.annotations.map((a) =>
            a.id === annotation.id ? annotation : a
          ),
        }));
      })
    );

    unregisterFns.push(
      socketService.onOnlineUsers((users) => {
        set({ onlineUsers: users });
      })
    );

    unregisterFns.push(
      socketService.onUserOnline((user) => {
        get().addOnlineUser(user);
      })
    );

    unregisterFns.push(
      socketService.onUserOffline(({ userId }) => {
        get().removeOnlineUser(userId);
      })
    );

    return () => {
      unregisterFns.forEach((fn) => fn());
    };
  },

  initOfflineSystem: () => {
    const unsubscribe = syncManager.subscribe((state) => {
      set({ syncState: state });
    });
    return unsubscribe;
  },

  forceSync: async () => {
    await syncManager.forceSync();
  },

  clearOfflineCache: async () => {
    await syncManager.clearCache();
  },

  refreshCacheStats: async () => {
    try {
      const stats = await syncManager.getCacheStats();
      set({ cacheStats: stats });
    } catch (error) {
      set({ cacheStats: null });
    }
  },
}));

export default useAppStore;
