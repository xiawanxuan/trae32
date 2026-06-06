import { BaseRepository } from './base.repository';
import { db } from '../database/db-context';
import { SpecimenEntity } from '../database/entities';
import { Specimen, CollectionLocation, SpecimenQueryParams } from '../../shared/types';

class SpecimenRepository extends BaseRepository<SpecimenEntity> {
  constructor() {
    super(db.specimens);
  }

  findBySpecimenNo(specimenNo: string): SpecimenEntity | undefined {
    return this.findOne(s => s.specimenNo === specimenNo);
  }

  findByCategory(category: string): SpecimenEntity[] {
    return this.findWhere(s => s.category === category);
  }

  findByStatus(status: string): SpecimenEntity[] {
    return this.findWhere(s => s.status === status);
  }

  findByCreatedBy(userId: string): SpecimenEntity[] {
    return this.findWhere(s => s.createdBy === userId);
  }

  search(params: SpecimenQueryParams): { items: SpecimenEntity[]; total: number } {
    const page = params.page || 1;
    const pageSize = params.pageSize || 10;

    const predicate = (s: SpecimenEntity): boolean => {
      let match = true;

      if (params.keyword) {
        const keyword = params.keyword.toLowerCase();
        match = match && (
          s.name.toLowerCase().includes(keyword) ||
          s.specimenNo.toLowerCase().includes(keyword) ||
          s.scientificName?.toLowerCase().includes(keyword) ||
          s.collector.toLowerCase().includes(keyword)
        );
      }

      if (params.category) {
        match = match && s.category === params.category;
      }

      if (params.status) {
        match = match && s.status === params.status;
      }

      if (params.startDate) {
        match = match && s.collectionDate >= params.startDate;
      }

      if (params.endDate) {
        match = match && s.collectionDate <= params.endDate;
      }

      return match;
    };

    const sortFn = (a: SpecimenEntity, b: SpecimenEntity): number => {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    };

    return this.paginate(page, pageSize, predicate, sortFn);
  }

  toSpecimen(entity: SpecimenEntity): Specimen {
    return {
      ...entity,
      collectionLocation: JSON.parse(entity.collectionLocation) as CollectionLocation,
      files: db.files.findWhere(f => f.specimenId === entity.id),
      annotations: [],
      createdByName: db.users.findById(entity.createdBy)?.name,
    };
  }

  toSpecimens(entities: SpecimenEntity[]): Specimen[] {
    return entities.map(e => this.toSpecimen(e));
  }
}

export const specimenRepository = new SpecimenRepository();
export default specimenRepository;
