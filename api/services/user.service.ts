import bcrypt from 'bcryptjs';
import userRepository from '../repositories/user.repository';
import roleRepository from '../repositories/role.repository';
import { BadRequestError, NotFoundError } from '../middleware/error-handler';
import { User, PaginatedResponse } from '../../shared/types';

class UserService {
  async getUsers(
    page = 1,
    pageSize = 10,
    role?: string,
    status?: string,
    keyword?: string
  ): Promise<PaginatedResponse<Omit<User, 'passwordHash'>>> {
    let predicate: ((u: any) => boolean) | undefined;
    
    if (role || status || keyword) {
      predicate = (u): boolean => {
        let match = true;
        if (role) match = match && u.role === role;
        if (status) match = match && u.status === status;
        if (keyword) {
          const kw = keyword.toLowerCase();
          match = match && (
            u.name.toLowerCase().includes(kw) ||
            u.username.toLowerCase().includes(kw) ||
            u.email.toLowerCase().includes(kw)
          );
        }
        return match;
      };
    }

    const { items, total } = userRepository.paginate(page, pageSize, predicate, 
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return {
      items: userRepository.toUsers(items),
      total,
      page,
      pageSize,
    };
  }

  async getUserById(id: string): Promise<Omit<User, 'passwordHash'>> {
    const user = userRepository.findById(id);
    if (!user) {
      throw new NotFoundError('用户不存在');
    }
    return userRepository.toUser(user);
  }

  async createUser(data: {
    username: string;
    email: string;
    password: string;
    name: string;
    role: string;
  }): Promise<Omit<User, 'passwordHash'>> {
    const existingUsername = userRepository.findByUsername(data.username);
    if (existingUsername) {
      throw new BadRequestError('用户名已存在');
    }

    const existingEmail = userRepository.findByEmail(data.email);
    if (existingEmail) {
      throw new BadRequestError('邮箱已被注册');
    }

    const role = roleRepository.findByName(data.role);
    if (!role) {
      throw new NotFoundError('角色不存在');
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    
    const user = userRepository.create({
      username: data.username,
      email: data.email,
      passwordHash,
      name: data.name,
      role: data.role as User['role'],
      status: 'active',
      roleId: role.id,
    });

    return userRepository.toUser(user);
  }

  async updateUser(id: string, data: Partial<User>): Promise<Omit<User, 'passwordHash'>> {
    const user = userRepository.findById(id);
    if (!user) {
      throw new NotFoundError('用户不存在');
    }

    if (data.username && data.username !== user.username) {
      const existing = userRepository.findByUsername(data.username);
      if (existing) {
        throw new BadRequestError('用户名已存在');
      }
    }

    if (data.email && data.email !== user.email) {
      const existing = userRepository.findByEmail(data.email);
      if (existing) {
        throw new BadRequestError('邮箱已被注册');
      }
    }

    let roleId = user.roleId;
    if (data.role && data.role !== user.role) {
      const role = roleRepository.findByName(data.role);
      if (!role) {
        throw new NotFoundError('角色不存在');
      }
      roleId = role.id;
    }

    const updated = userRepository.update(id, {
      ...data,
      roleId,
    });

    if (!updated) {
      throw new NotFoundError('用户不存在');
    }

    return userRepository.toUser(updated);
  }

  async updateUserRole(id: string, role: string): Promise<Omit<User, 'passwordHash'>> {
    const roleEntity = roleRepository.findByName(role);
    if (!roleEntity) {
      throw new NotFoundError('角色不存在');
    }

    const updated = userRepository.update(id, {
      role: role as User['role'],
      roleId: roleEntity.id,
    });

    if (!updated) {
      throw new NotFoundError('用户不存在');
    }

    return userRepository.toUser(updated);
  }

  async updateUserStatus(id: string, status: User['status']): Promise<Omit<User, 'passwordHash'>> {
    const updated = userRepository.update(id, { status });
    if (!updated) {
      throw new NotFoundError('用户不存在');
    }
    return userRepository.toUser(updated);
  }

  async deleteUser(id: string): Promise<{ message: string }> {
    const user = userRepository.findById(id);
    if (!user) {
      throw new NotFoundError('用户不存在');
    }

    if (user.username === 'admin') {
      throw new BadRequestError('不能删除系统管理员');
    }

    userRepository.delete(id);
    return { message: '用户删除成功' };
  }

  getRoles() {
    return roleRepository.findAll().map(role => ({
      ...role,
      permissions: roleRepository.getRolePermissions(role.id),
    }));
  }
}

export const userService = new UserService();
export default userService;
