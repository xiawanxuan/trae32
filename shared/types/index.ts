// 用户相关类型
export interface User {
  id: string;
  username: string;
  email: string;
  role: 'admin' | 'curator' | 'researcher' | 'guest';
  name: string;
  avatar?: string;
  status: 'active' | 'inactive' | 'pending';
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
}

export interface Role {
  id: string;
  name: string;
  displayName: string;
  description: string;
  permissions: Permission[];
}

export interface Permission {
  id: string;
  name: string;
  resource: string;
  action: string;
  description?: string;
}

export interface LoginRequest {
  username: string;
  password: string;
  remember?: boolean;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
  permissions: string[];
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  name: string;
}

// 标本元数据类型
export interface CollectionLocation {
  country: string;
  province: string;
  city: string;
  latitude?: number;
  longitude?: number;
  coordinates?: { lat: number; lng: number };
}

export interface Taxonomy {
  kingdom?: string;
  phylum?: string;
  class?: string;
  order?: string;
  family?: string;
  genus?: string;
  species?: string;
}

export interface Identification {
  identifiedBy?: string;
  dateIdentified?: string;
  identificationMethod?: string;
  identificationNotes?: string;
}

export interface Specimen {
  id: string;
  specimenNo: string;
  catalogNumber?: string;
  name: string;
  commonName?: string;
  scientificName?: string;
  category: string;
  collectionDate: string;
  collectionLocation: CollectionLocation;
  collector: string;
  collectedBy?: string;
  identifier?: string;
  identificationDate?: string;
  identification?: Identification;
  taxonomy?: Taxonomy;
  description?: string;
  status: 'draft' | 'pending' | 'approved' | 'archived';
  files: FileItem[];
  annotations: Annotation[];
  createdBy: string;
  createdByName?: string;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface SpecimenFormData {
  specimenNo: string;
  name: string;
  scientificName?: string;
  category: string;
  collectionDate: string;
  collectionLocation: CollectionLocation;
  collector: string;
  identifier?: string;
  identificationDate?: string;
  description?: string;
}

export interface SpecimenQueryParams {
  page?: number;
  pageSize?: number;
  keyword?: string;
  category?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
}

// 批注类型
export interface Annotation {
  id: string;
  specimenId: string;
  specimen?: Specimen;
  fieldName?: string;
  selectedText?: string;
  startOffset?: number;
  endOffset?: number;
  content: string;
  priority: 'low' | 'medium' | 'high';
  author: User;
  createdBy: User;
  replies: AnnotationReply[];
  status: 'open' | 'resolved' | 'closed';
  createdAt: string;
  updatedAt: string;
}

export interface AnnotationReply {
  id: string;
  content: string;
  author: User;
  createdBy: User;
  createdAt: string;
}

export interface CreateAnnotationRequest {
  fieldName?: string;
  selectedText?: string;
  startOffset?: number;
  endOffset?: number;
  content: string;
}

export interface CreateReplyRequest {
  content: string;
}

// 文件类型
export interface FileItem {
  id: string;
  originalName: string;
  fileName: string;
  mimeType: string;
  size: number;
  uploadPath: string;
  specimenId?: string;
  uploadedBy: string;
  uploadedByName?: string;
  uploadedAt: string;
  createdAt: string;
}

// 实时消息类型
export type RealtimeMessageType = 
  | 'annotation_created' 
  | 'annotation_updated' 
  | 'annotation_reply'
  | 'user_online' 
  | 'user_offline'
  | 'user_typing';

export interface RealtimeMessage<T = unknown> {
  type: RealtimeMessageType;
  payload: T;
  timestamp: string;
}

export interface OnlineUser {
  userId: string;
  userName: string;
  role: string;
  socketId: string;
  joinedAt: string;
}

export interface TypingIndicator {
  userId: string;
  userName: string;
  annotationId: string;
  specimenId: string;
  isTyping: boolean;
}

// 通用响应类型
export interface ApiResponse<T = unknown> {
  code: number;
  message: string;
  data: T;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

// 权限常量
export const PERMISSIONS = {
  USER_READ: 'user:read',
  USER_WRITE: 'user:write',
  USER_DELETE: 'user:delete',
  SPECIMEN_READ: 'specimen:read',
  SPECIMEN_WRITE: 'specimen:write',
  SPECIMEN_DELETE: 'specimen:delete',
  ANNOTATION_READ: 'annotation:read',
  ANNOTATION_WRITE: 'annotation:write',
  ANNOTATION_RESOLVE: 'annotation:resolve',
  FILE_READ: 'file:read',
  FILE_UPLOAD: 'file:upload',
  FILE_DELETE: 'file:delete',
  PERMISSION_READ: 'permission:read',
  PERMISSION_WRITE: 'permission:write',
} as const;

export const ROLES = {
  ADMIN: 'admin',
  CURATOR: 'curator',
  RESEARCHER: 'researcher',
  GUEST: 'guest',
} as const;

export const SPECIMEN_CATEGORIES = [
  '植物标本',
  '动物标本',
  '昆虫标本',
  '化石标本',
  '矿石标本',
  '土壤标本',
  '其他',
] as const;

export const SPECIMEN_STATUS = {
  DRAFT: 'draft',
  PENDING: 'pending',
  APPROVED: 'approved',
  ARCHIVED: 'archived',
} as const;

export const ANNOTATION_STATUS = {
  OPEN: 'open',
  RESOLVED: 'resolved',
  CLOSED: 'closed',
} as const;

export const ANNOTATION_PRIORITY = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
} as const;

export const FILE_CATEGORIES = [
  '照片',
  '文档',
  '数据',
  '其他',
] as const;
