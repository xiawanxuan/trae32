import { MemoryDatabase, MemoryEntity } from '../database/memory-db';

export abstract class BaseRepository<T extends MemoryEntity> {
  constructor(protected db: MemoryDatabase<T>) {}

  create(entity: Omit<T, 'id' | 'createdAt' | 'updatedAt'>): T {
    return this.db.create(entity);
  }

  findById(id: string): T | undefined {
    return this.db.findById(id);
  }

  findAll(): T[] {
    return this.db.findAll();
  }

  findWhere(predicate: (entity: T) => boolean): T[] {
    return this.db.findWhere(predicate);
  }

  findOne(predicate: (entity: T) => boolean): T | undefined {
    return this.db.findOne(predicate);
  }

  update(id: string, updates: Partial<T>): T | undefined {
    return this.db.update(id, updates);
  }

  delete(id: string): boolean {
    return this.db.delete(id);
  }

  count(): number {
    return this.db.count();
  }

  countWhere(predicate: (entity: T) => boolean): number {
    return this.db.countWhere(predicate);
  }

  paginate(
    page: number,
    pageSize: number,
    predicate?: (entity: T) => boolean,
    sortFn?: (a: T, b: T) => number
  ): { items: T[]; total: number } {
    return this.db.paginate(page, pageSize, predicate, sortFn);
  }

  bulkCreate(entities: Array<Omit<T, 'id' | 'createdAt' | 'updatedAt'>>): T[] {
    return this.db.bulkCreate(entities);
  }
}
