import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import { 
  User, 
  LoginRequest, 
  LoginResponse, 
  Specimen, 
  SpecimenFormData,
  SpecimenQueryParams,
  PaginatedResponse,
  Annotation,
  CreateAnnotationRequest,
  CreateReplyRequest,
  FileItem,
  ApiResponse,
  Role,
} from '@shared/types';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const axiosInstance: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosInstance.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

const request = async <T>(config: AxiosRequestConfig): Promise<T> => {
  try {
    const response = await axiosInstance.request<ApiResponse<T>>(config);
    return (response as unknown as ApiResponse<T>).data;
  } catch (error: any) {
    if (error.response?.data) {
      throw new Error(error.response.data.message || '请求失败');
    }
    throw error;
  }
};

export const authAPI = {
  login: (data: LoginRequest): Promise<LoginResponse> =>
    request({ method: 'POST', url: '/auth/login', data }),
  
  register: (data: { username: string; email: string; password: string; name: string }): Promise<{ message: string }> =>
    request({ method: 'POST', url: '/auth/register', data }),
  
  refreshToken: (refreshToken: string): Promise<Omit<LoginResponse, 'refreshToken'>> =>
    request({ method: 'POST', url: '/auth/refresh', data: { refreshToken } }),
  
  logout: (): Promise<{ message: string }> =>
    request({ method: 'POST', url: '/auth/logout' }),
  
  changePassword: (data: { oldPassword: string; newPassword: string }): Promise<{ message: string }> =>
    request({ method: 'POST', url: '/auth/change-password', data }),
  
  getCurrentUser: (): Promise<{ user: User; permissions: string[] }> =>
    request({ method: 'GET', url: '/auth/me' }),
};

export const specimenAPI = {
  getDashboardStats: (): Promise<{
    total: number;
    draft: number;
    pending: number;
    approved: number;
    archived: number;
    annotations: number;
    files: number;
    recent: Specimen[];
  }> =>
    request({ method: 'GET', url: '/specimens/stats' }),
  
  getSpecimens: (params: SpecimenQueryParams): Promise<PaginatedResponse<Specimen>> =>
    request({ method: 'GET', url: '/specimens', params }),
  
  getSpecimen: (id: string): Promise<Specimen> =>
    request({ method: 'GET', url: `/specimens/${id}` }),
  
  createSpecimen: (data: SpecimenFormData): Promise<Specimen> =>
    request({ method: 'POST', url: '/specimens', data }),
  
  updateSpecimen: (id: string, data: Partial<SpecimenFormData>): Promise<Specimen> =>
    request({ method: 'PUT', url: `/specimens/${id}`, data }),
  
  updateSpecimenStatus: (id: string, status: Specimen['status']): Promise<Specimen> =>
    request({ method: 'PATCH', url: `/specimens/${id}/status`, data: { status } }),
  
  deleteSpecimen: (id: string): Promise<{ message: string }> =>
    request({ method: 'DELETE', url: `/specimens/${id}` }),
};

export const annotationAPI = {
  getRecentAnnotations: (limit = 10): Promise<Annotation[]> =>
    request({ method: 'GET', url: '/annotations/recent', params: { limit } }),
  
  getAnnotationsBySpecimen: (specimenId: string): Promise<Annotation[]> =>
    request({ method: 'GET', url: `/annotations/specimen/${specimenId}` }),
  
  getAnnotation: (id: string): Promise<Annotation> =>
    request({ method: 'GET', url: `/annotations/${id}` }),
  
  createAnnotation: (specimenId: string, data: CreateAnnotationRequest): Promise<Annotation> =>
    request({ method: 'POST', url: `/annotations/specimen/${specimenId}`, data }),
  
  updateAnnotation: (id: string, data: Partial<CreateAnnotationRequest>): Promise<Annotation> =>
    request({ method: 'PUT', url: `/annotations/${id}`, data }),
  
  updateAnnotationStatus: (id: string, status: Annotation['status']): Promise<Annotation> =>
    request({ method: 'PATCH', url: `/annotations/${id}/status`, data: { status } }),
  
  addReply: (id: string, data: CreateReplyRequest): Promise<Annotation> =>
    request({ method: 'POST', url: `/annotations/${id}/reply`, data }),
  
  deleteAnnotation: (id: string): Promise<{ message: string }> =>
    request({ method: 'DELETE', url: `/annotations/${id}` }),
};

export const fileAPI = {
  getStorageStats: (): Promise<{ totalFiles: number; totalSize: number }> =>
    request({ method: 'GET', url: '/files/stats' }),
  
  getFiles: (params: {
    page?: number;
    pageSize?: number;
    specimenId?: string;
    mimeType?: string;
    keyword?: string;
  }): Promise<PaginatedResponse<FileItem>> =>
    request({ method: 'GET', url: '/files', params }),
  
  getFile: (id: string): Promise<FileItem> =>
    request({ method: 'GET', url: `/files/${id}` }),
  
  uploadFile: (file: File, specimenId?: string, onProgress?: (percent: number) => void): Promise<FileItem> => {
    const formData = new FormData();
    formData.append('file', file);
    if (specimenId) {
      formData.append('specimenId', specimenId);
    }
    
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const token = localStorage.getItem('accessToken');
      
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && onProgress) {
          onProgress(Math.round((e.loaded / e.total) * 100));
        }
      };
      
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          const response = JSON.parse(xhr.responseText);
          if (response.code === 0) {
            resolve(response.data);
          } else {
            reject(new Error(response.message));
          }
        } else {
          reject(new Error('上传失败'));
        }
      };
      
      xhr.onerror = () => reject(new Error('上传失败'));
      
      xhr.open('POST', `${API_BASE_URL}/files/upload`);
      if (token) {
        xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      }
      xhr.send(formData);
    });
  },
  
  downloadFile: (id: string): void => {
    const token = localStorage.getItem('accessToken');
    const url = `${API_BASE_URL}/files/${id}/download`;
    
    const a = document.createElement('a');
    a.href = url;
    if (token) {
      a.href = `${url}?token=${token}`;
    }
    a.click();
  },
  
  deleteFile: (id: string): Promise<{ message: string }> =>
    request({ method: 'DELETE', url: `/files/${id}` }),
  
  linkFileToSpecimen: (fileId: string, specimenId: string): Promise<FileItem> =>
    request({ method: 'PATCH', url: `/files/${fileId}/link`, data: { specimenId } }),
  
  unlinkFileFromSpecimen: (fileId: string): Promise<FileItem> =>
    request({ method: 'PATCH', url: `/files/${fileId}/unlink` }),
};

export const userAPI = {
  getRoles: (): Promise<Role[]> =>
    request({ method: 'GET', url: '/users/roles' }),
  
  getUsers: (params: {
    page?: number;
    pageSize?: number;
    role?: string;
    status?: string;
    keyword?: string;
  }): Promise<PaginatedResponse<User>> =>
    request({ method: 'GET', url: '/users', params }),
  
  getUser: (id: string): Promise<User> =>
    request({ method: 'GET', url: `/users/${id}` }),
  
  createUser: (data: {
    username: string;
    email: string;
    password: string;
    name: string;
    role: string;
  }): Promise<User> =>
    request({ method: 'POST', url: '/users', data }),
  
  updateUser: (id: string, data: Partial<User>): Promise<User> =>
    request({ method: 'PUT', url: `/users/${id}`, data }),
  
  updateUserRole: (id: string, role: string): Promise<User> =>
    request({ method: 'PATCH', url: `/users/${id}/role`, data: { role } }),
  
  updateUserStatus: (id: string, status: User['status']): Promise<User> =>
    request({ method: 'PATCH', url: `/users/${id}/status`, data: { status } }),
  
  deleteUser: (id: string): Promise<{ message: string }> =>
    request({ method: 'DELETE', url: `/users/${id}` }),
};

export default axiosInstance;
