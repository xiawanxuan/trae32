import annotationRepository from '../repositories/annotation.repository';
import specimenRepository from '../repositories/specimen.repository';
import { NotFoundError, ForbiddenError } from '../middleware/error-handler';
import { Annotation, CreateAnnotationRequest, CreateReplyRequest, ROLES } from '../../shared/types';

class AnnotationService {
  async getAnnotationsBySpecimenId(specimenId: string): Promise<Annotation[]> {
    const specimen = specimenRepository.findById(specimenId);
    if (!specimen) {
      throw new NotFoundError('标本不存在');
    }

    const entities = annotationRepository.findBySpecimenId(specimenId);
    return annotationRepository.toAnnotations(entities);
  }

  async getAnnotationById(id: string): Promise<Annotation> {
    const entity = annotationRepository.findById(id);
    if (!entity) {
      throw new NotFoundError('批注不存在');
    }
    return annotationRepository.toAnnotation(entity);
  }

  async createAnnotation(
    specimenId: string,
    data: CreateAnnotationRequest,
    userId: string
  ): Promise<Annotation> {
    const specimen = specimenRepository.findById(specimenId);
    if (!specimen) {
      throw new NotFoundError('标本不存在');
    }

    const entity = annotationRepository.create({
      specimenId,
      authorId: userId,
      content: data.content,
      fieldName: data.fieldName,
      selectedText: data.selectedText,
      startOffset: data.startOffset,
      endOffset: data.endOffset,
      status: 'open',
      priority: 'medium',
    });

    return annotationRepository.toAnnotation(entity);
  }

  async updateAnnotation(
    id: string,
    data: Partial<CreateAnnotationRequest>,
    userId: string,
    userRole: string
  ): Promise<Annotation> {
    const entity = annotationRepository.findById(id);
    if (!entity) {
      throw new NotFoundError('批注不存在');
    }

    if (userRole !== ROLES.ADMIN && entity.authorId !== userId) {
      throw new ForbiddenError('无权限修改此批注');
    }

    const updated = annotationRepository.update(id, {
      content: data.content,
      fieldName: data.fieldName,
      selectedText: data.selectedText,
      startOffset: data.startOffset,
      endOffset: data.endOffset,
    });

    if (!updated) {
      throw new NotFoundError('批注不存在');
    }

    return annotationRepository.toAnnotation(updated);
  }

  async updateAnnotationStatus(
    id: string,
    status: Annotation['status'],
    userId: string,
    userRole: string
  ): Promise<Annotation> {
    const entity = annotationRepository.findById(id);
    if (!entity) {
      throw new NotFoundError('批注不存在');
    }

    if (userRole !== ROLES.ADMIN && userRole !== ROLES.CURATOR && entity.authorId !== userId) {
      throw new ForbiddenError('无权限修改此批注状态');
    }

    const updated = annotationRepository.update(id, { status });
    if (!updated) {
      throw new NotFoundError('批注不存在');
    }

    return annotationRepository.toAnnotation(updated);
  }

  async addReply(
    annotationId: string,
    data: CreateReplyRequest,
    userId: string
  ): Promise<Annotation> {
    const entity = annotationRepository.findById(annotationId);
    if (!entity) {
      throw new NotFoundError('批注不存在');
    }

    annotationRepository.addReply(annotationId, userId, data.content);

    const updated = annotationRepository.findById(annotationId)!;
    return annotationRepository.toAnnotation(updated);
  }

  async deleteAnnotation(
    id: string,
    userId: string,
    userRole: string
  ): Promise<{ message: string }> {
    const entity = annotationRepository.findById(id);
    if (!entity) {
      throw new NotFoundError('批注不存在');
    }

    if (userRole !== ROLES.ADMIN && entity.authorId !== userId) {
      throw new ForbiddenError('无权限删除此批注');
    }

    annotationRepository.delete(id);
    return { message: '批注删除成功' };
  }

  async getRecentAnnotations(limit = 10): Promise<Annotation[]> {
    const { items } = annotationRepository.paginate(1, limit, undefined,
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return annotationRepository.toAnnotations(items);
  }
}

export const annotationService = new AnnotationService();
export default annotationService;
