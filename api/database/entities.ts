import { MemoryEntity } from './memory-db';
import { User, Role, Permission, Specimen, Annotation, AnnotationReply, FileItem, CollectionLocation, Identification, Taxonomy } from '../../shared/types';

export interface UserEntity extends User, MemoryEntity {
  passwordHash: string;
  roleId: string;
}

export interface RoleEntity extends Role, MemoryEntity {}

export interface PermissionEntity extends Permission, MemoryEntity {}

export interface RolePermissionEntity extends MemoryEntity {
  roleId: string;
  permissionId: string;
}

export interface SpecimenEntity extends MemoryEntity {
  specimenNo: string;
  catalogNumber?: string;
  name: string;
  commonName?: string;
  scientificName?: string;
  category: string;
  collectionDate: string;
  collectionLocation: string;
  collector: string;
  collectedBy?: string;
  identifier?: string;
  identificationDate?: string;
  identification?: Identification;
  taxonomy?: Taxonomy;
  description?: string;
  status: 'draft' | 'pending' | 'approved' | 'archived';
  createdBy: string;
  version: number;
}

export interface AnnotationEntity extends Omit<Annotation, 'author' | 'replies' | 'createdBy'>, MemoryEntity {
  authorId: string;
  priority: 'low' | 'medium' | 'high';
}

export interface AnnotationReplyEntity extends Omit<AnnotationReply, 'author' | 'createdBy'>, MemoryEntity {
  annotationId: string;
  authorId: string;
}

export interface FileEntity extends Omit<FileItem, 'uploadedByName'>, MemoryEntity {}

export interface RefreshTokenEntity extends MemoryEntity {
  userId: string;
  token: string;
  expiresAt: string;
}
