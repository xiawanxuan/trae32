import { BaseRepository } from './base.repository';
import { db } from '../database/db-context';
import { UserEntity } from '../database/entities';
import { User } from '../../shared/types';

class UserRepository extends BaseRepository<UserEntity> {
  constructor() {
    super(db.users);
  }

  findByUsername(username: string): UserEntity | undefined {
    return this.findOne(u => u.username === username);
  }

  findByEmail(email: string): UserEntity | undefined {
    return this.findOne(u => u.email === email);
  }

  findByRole(role: string): UserEntity[] {
    return this.findWhere(u => u.role === role);
  }

  findByStatus(status: string): UserEntity[] {
    return this.findWhere(u => u.status === status);
  }

  toUser(entity: UserEntity): Omit<User, 'passwordHash'> {
    const { passwordHash, ...user } = entity;
    return user;
  }

  toUsers(entities: UserEntity[]): Omit<User, 'passwordHash'>[] {
    return entities.map(e => this.toUser(e));
  }
}

export const userRepository = new UserRepository();
export default userRepository;
