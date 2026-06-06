import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User, LoginRequest, LoginResponse, PERMISSIONS, ROLES } from '@shared/types';
import { authAPI } from '@/services/api';
import socketService from '@/services/socket';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  permissions: string[];
  loading: boolean;
  error: string | null;
  
  login: (data: LoginRequest) => Promise<LoginResponse>;
  register: (data: { username: string; email: string; password: string; name: string }) => Promise<void>;
  logout: () => Promise<void>;
  refreshTokenFn: () => Promise<void>;
  changePassword: (oldPassword: string, newPassword: string) => Promise<void>;
  clearError: () => void;
  hasPermission: (permission: string) => boolean;
  hasRole: (role: string) => boolean;
  isAdmin: () => boolean;
  isCurator: () => boolean;
  isResearcher: () => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      permissions: [],
      loading: false,
      error: null,

      login: async (data: LoginRequest) => {
        set({ loading: true, error: null });
        try {
          const response = await authAPI.login(data);
          set({
            user: response.user,
            accessToken: response.accessToken,
            refreshToken: response.refreshToken,
            permissions: response.permissions,
            loading: false,
          });
          
          try {
            await socketService.connect(response.accessToken);
          } catch (socketError) {
            console.warn('WebSocket connection failed:', socketError);
          }
          
          return response;
        } catch (error: any) {
          set({ error: error.message || '登录失败', loading: false });
          throw error;
        }
      },

      register: async (data) => {
        set({ loading: true, error: null });
        try {
          await authAPI.register(data);
          set({ loading: false });
        } catch (error: any) {
          set({ error: error.message || '注册失败', loading: false });
          throw error;
        }
      },

      logout: async () => {
        set({ loading: true });
        try {
          await authAPI.logout();
        } catch (error) {
          console.error('Logout error:', error);
        } finally {
          socketService.disconnect();
          set({
            user: null,
            accessToken: null,
            refreshToken: null,
            permissions: [],
            loading: false,
            error: null,
          });
        }
      },

      refreshTokenFn: async () => {
        const { refreshToken } = get();
        if (!refreshToken) {
          throw new Error('没有刷新令牌');
        }
        
        try {
          const response = await authAPI.refreshToken(refreshToken);
          set({
            user: response.user,
            accessToken: response.accessToken,
            permissions: response.permissions,
          });
        } catch (error) {
          get().logout();
          throw error;
        }
      },

      changePassword: async (oldPassword: string, newPassword: string) => {
        set({ loading: true, error: null });
        try {
          await authAPI.changePassword({ oldPassword, newPassword });
          set({ loading: false });
        } catch (error: any) {
          set({ error: error.message || '密码修改失败', loading: false });
          throw error;
        }
      },

      clearError: () => set({ error: null }),

      hasPermission: (permission: string) => {
        const { permissions, user } = get();
        if (user?.role === ROLES.ADMIN) return true;
        return permissions.includes(permission);
      },

      hasRole: (role: string) => {
        const { user } = get();
        return user?.role === role;
      },

      isAdmin: () => get().user?.role === ROLES.ADMIN,
      isCurator: () => get().user?.role === ROLES.CURATOR || get().user?.role === ROLES.ADMIN,
      isResearcher: () => 
        ['admin', 'curator', 'researcher'].includes(get().user?.role || ''),
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        permissions: state.permissions,
      }),
    }
  )
);

export default useAuthStore;
