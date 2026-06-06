import { BaseRepository } from './base.repository';
import { db } from '../database/db-context';
import { AnnotationEntity, AnnotationReplyEntity, UserEntity } from '../database/entities';
import { Annotation, AnnotationReply, User } from '../../shared/types';

class AnnotationRepository extends BaseRepository<AnnotationEntity> {
  constructor() {
    super(db.annotations);
  }

  findBySpecimenId(specimenId: string): AnnotationEntity[] {
    return this.findWhere(a => a.specimenId === specimenId);
  }

  findByAuthorId(authorId: string): AnnotationEntity[] {
    return this.findWhere(a => a.authorId === authorId);
  }

  findByStatus(status: string): AnnotationEntity[] {
    return this.findWhere(a => a.status === status);
  }

  getReplies(annotationId: string): AnnotationReplyEntity[] {
    return db.annotationReplies.findWhere(r => r.annotationId === annotationId);
  }

  addReply(annotationId: string, authorId: string, content: string): AnnotationReplyEntity {
    return db.annotationReplies.create({
      annotationId,
      authorId,
      content,
    });
  }

  toAnnotation(entity: AnnotationEntity): Annotation {
    const author = db.users.findById(entity.authorId);
    const replies = this.getReplies(entity.id);
    const user = this.toAuthorUser(author);
    
    return {
      ...entity,
      priority: entity.priority || 'medium',
      author: user,
      createdBy: user,
      replies: replies.map(r => this.toReply(r)),
    };
  }

  toAnnotations(entities: AnnotationEntity[]): Annotation[] {
    return entities.map(e => this.toAnnotation(e));
  }

  private toAuthorUser(user: UserEntity | undefined): User {
    if (!user) {
      return {
        id: '',
        username: '',
        email: '',
        role: 'guest',
        name: '未知用户',
        status: 'active',
        createdAt: '',
        updatedAt: '',
      };
    }
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      name: user.name,
      avatar: user.avatar,
      status: user.status,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      lastLoginAt: user.lastLoginAt,
    };
  }

  private toReply(entity: AnnotationReplyEntity): AnnotationReply {
    const author = db.users.findById(entity.authorId);
    const user = this.toAuthorUser(author);
    return {
      id: entity.id,
      content: entity.content,
      author: user,
      createdBy: user,
      createdAt: entity.createdAt,
    };
  }
}

export const annotationRepository = new AnnotationRepository();
export default annotationRepository;
