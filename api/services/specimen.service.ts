import specimenRepository from '../repositories/specimen.repository';
import annotationRepository from '../repositories/annotation.repository';
import { BadRequestError, NotFoundError, ForbiddenError } from '../middleware/error-handler';
import { Specimen, SpecimenFormData, SpecimenQueryParams, PaginatedResponse, ROLES } from '../../shared/types';

class SpecimenService {
  async getSpecimens(params: SpecimenQueryParams, userRole: string): Promise<PaginatedResponse<Specimen>> {
    const { items, total } = specimenRepository.search(params);
    
    if (userRole === ROLES.GUEST) {
      const filteredItems = items.filter(s => s.status === 'approved');
      return {
        items: specimenRepository.toSpecimens(filteredItems),
        total: filteredItems.length,
        page: params.page || 1,
        pageSize: params.pageSize || 10,
      };
    }
    
    return {
      items: specimenRepository.toSpecimens(items),
      total,
      page: params.page || 1,
      pageSize: params.pageSize || 10,
    };
  }

  async getSpecimenById(id: string, userRole: string): Promise<Specimen> {
    const entity = specimenRepository.findById(id);
    if (!entity) {
      throw new NotFoundError('标本不存在');
    }

    if (userRole === ROLES.GUEST && entity.status !== 'approved') {
      throw new ForbiddenError('无权限查看此标本');
    }

    const specimen = specimenRepository.toSpecimen(entity);
    specimen.annotations = annotationRepository.toAnnotations(
      annotationRepository.findBySpecimenId(id)
    );

    return specimen;
  }

  async createSpecimen(data: SpecimenFormData, userId: string): Promise<Specimen> {
    const existing = specimenRepository.findBySpecimenNo(data.specimenNo);
    if (existing) {
      throw new BadRequestError('标本编号已存在');
    }

    const entity = specimenRepository.create({
      ...data,
      collectionLocation: JSON.stringify(data.collectionLocation),
      status: 'draft',
      createdBy: userId,
      version: 1,
    });

    return specimenRepository.toSpecimen(entity);
  }

  async updateSpecimen(id: string, data: Partial<SpecimenFormData>, userId: string, userRole: string): Promise<Specimen> {
    const entity = specimenRepository.findById(id);
    if (!entity) {
      throw new NotFoundError('标本不存在');
    }

    if (data.specimenNo && data.specimenNo !== entity.specimenNo) {
      const existing = specimenRepository.findBySpecimenNo(data.specimenNo);
      if (existing) {
        throw new BadRequestError('标本编号已存在');
      }
    }

    if (userRole !== ROLES.ADMIN && entity.createdBy !== userId) {
      throw new ForbiddenError('无权限修改此标本');
    }

    const updates: Partial<any> = { ...data, version: entity.version + 1 };
    if (data.collectionLocation) {
      updates.collectionLocation = JSON.stringify(data.collectionLocation);
    }

    const updated = specimenRepository.update(id, updates);
    if (!updated) {
      throw new NotFoundError('标本不存在');
    }

    return specimenRepository.toSpecimen(updated);
  }

  async updateSpecimenStatus(id: string, status: Specimen['status'], userId: string, userRole: string): Promise<Specimen> {
    const entity = specimenRepository.findById(id);
    if (!entity) {
      throw new NotFoundError('标本不存在');
    }

    if (userRole !== ROLES.ADMIN && entity.createdBy !== userId) {
      throw new ForbiddenError('无权限修改此标本状态');
    }

    const updated = specimenRepository.update(id, { status });
    if (!updated) {
      throw new NotFoundError('标本不存在');
    }

    return specimenRepository.toSpecimen(updated);
  }

  async deleteSpecimen(id: string, userRole: string): Promise<{ message: string }> {
    if (userRole !== ROLES.ADMIN) {
      throw new ForbiddenError('只有系统管理员可以删除标本');
    }

    const entity = specimenRepository.findById(id);
    if (!entity) {
      throw new NotFoundError('标本不存在');
    }

    specimenRepository.delete(id);
    return { message: '标本删除成功' };
  }

  async getDashboardStats(userRole: string, userId?: string): Promise<{
    total: number;
    draft: number;
    pending: number;
    approved: number;
    archived: number;
    annotations: number;
    files: number;
    recent: Specimen[];
  }> {
    let total = specimenRepository.count();
    let draft = specimenRepository.countWhere(s => s.status === 'draft');
    let pending = specimenRepository.countWhere(s => s.status === 'pending');
    let approved = specimenRepository.countWhere(s => s.status === 'approved');
    let archived = specimenRepository.countWhere(s => s.status === 'archived');

    if (userRole === ROLES.CURATOR && userId) {
      total = specimenRepository.countWhere(s => s.createdBy === userId);
      draft = specimenRepository.countWhere(s => s.status === 'draft' && s.createdBy === userId);
      pending = specimenRepository.countWhere(s => s.status === 'pending' && s.createdBy === userId);
      approved = specimenRepository.countWhere(s => s.status === 'approved' && s.createdBy === userId);
      archived = specimenRepository.countWhere(s => s.status === 'archived' && s.createdBy === userId);
    }

    if (userRole === ROLES.GUEST) {
      total = approved;
      draft = 0;
      pending = 0;
      archived = 0;
    }

    const annotations = annotationRepository.count();
    const files = specimenRepository.count();

    const recentEntities = specimenRepository.paginate(1, 5, undefined,
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return {
      total,
      draft,
      pending,
      approved,
      archived,
      annotations,
      files,
      recent: specimenRepository.toSpecimens(recentEntities.items),
    };
  }
}

export const specimenService = new SpecimenService();
export default specimenService;
