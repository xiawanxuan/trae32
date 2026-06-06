import { v4 as uuidv4 } from 'uuid';

export interface MemoryEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export class MemoryDatabase<T extends MemoryEntity> {
  private data: Map<string, T> = new Map();

  create(entity: Omit<T, 'id' | 'createdAt' | 'updatedAt'>): T {
    const now = new Date().toISOString();
    const newEntity = {
      ...entity,
      id: uuidv4(),
      createdAt: now,
      updatedAt: now,
    } as T;
    this.data.set(newEntity.id, newEntity);
    return newEntity;
  }

  findById(id: string): T | undefined {
    return this.data.get(id);
  }

  findAll(): T[] {
    return Array.from(this.data.values());
  }

  findWhere(predicate: (entity: T) => boolean): T[] {
    return Array.from(this.data.values()).filter(predicate);
  }

  findOne(predicate: (entity: T) => boolean): T | undefined {
    return Array.from(this.data.values()).find(predicate);
  }

  update(id: string, updates: Partial<T>): T | undefined {
    const entity = this.data.get(id);
    if (!entity) return undefined;
    
    const updated = {
      ...entity,
      ...updates,
      id,
      updatedAt: new Date().toISOString(),
    } as T;
    this.data.set(id, updated);
    return updated;
  }

  delete(id: string): boolean {
    return this.data.delete(id);
  }

  count(): number {
    return this.data.size;
  }

  countWhere(predicate: (entity: T) => boolean): number {
    return Array.from(this.data.values()).filter(predicate).length;
  }

  paginate(
    page: number,
    pageSize: number,
    predicate?: (entity: T) => boolean,
    sortFn?: (a: T, b: T) => number
  ): { items: T[]; total: number } {
    let items = Array.from(this.data.values());
    
    if (predicate) {
      items = items.filter(predicate);
    }
    
    if (sortFn) {
      items = items.sort(sortFn);
    }
    
    const total = items.length;
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    
    return {
      items: items.slice(start, end),
      total,
    };
  }

  bulkCreate(entities: Array<Omit<T, 'id' | 'createdAt' | 'updatedAt'>>): T[] {
    return entities.map(e => this.create(e));
  }

  clear(): void {
    this.data.clear();
  }
}

export default MemoryDatabase;
