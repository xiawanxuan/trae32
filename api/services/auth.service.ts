import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import userRepository from '../repositories/user.repository';
import roleRepository from '../repositories/role.repository';
import { generateAccessToken, generateRefreshToken, JWTPayload } from '../utils/jwt';
import { db } from '../database/db-context';
import { BadRequestError, UnauthorizedError, NotFoundError } from '../middleware/error-handler';
import { LoginRequest, RegisterRequest, LoginResponse } from '../../shared/types';

class AuthService {
  async login(request: LoginRequest): Promise<LoginResponse> {
    const user = userRepository.findByUsername(request.username);
    if (!user) {
      throw new UnauthorizedError('用户名或密码错误');
    }

    if (user.status !== 'active') {
      throw new UnauthorizedError('账户未激活，请联系管理员');
    }

    const isValid = await bcrypt.compare(request.password, user.passwordHash);
    if (!isValid) {
      throw new UnauthorizedError('用户名或密码错误');
    }

    const permissions = roleRepository.getRolePermissionNames(user.roleId);
    
    const payload: JWTPayload = {
      userId: user.id,
      username: user.username,
      role: user.role,
      permissions,
    };

    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    
    db.refreshTokens.create({
      userId: user.id,
      token: refreshToken,
      expiresAt: expiresAt.toISOString(),
    });

    userRepository.update(user.id, { lastLoginAt: new Date().toISOString() });

    return {
      accessToken,
      refreshToken,
      user: userRepository.toUser(user),
      permissions,
    };
  }

  async register(request: RegisterRequest): Promise<{ message: string }> {
    const existingUsername = userRepository.findByUsername(request.username);
    if (existingUsername) {
      throw new BadRequestError('用户名已存在');
    }

    const existingEmail = userRepository.findByEmail(request.email);
    if (existingEmail) {
      throw new BadRequestError('邮箱已被注册');
    }

    const passwordHash = await bcrypt.hash(request.password, 10);
    const researcherRole = roleRepository.findByName('researcher');
    
    if (!researcherRole) {
      throw new NotFoundError('角色不存在');
    }

    userRepository.create({
      username: request.username,
      email: request.email,
      passwordHash,
      name: request.name,
      role: 'researcher',
      status: 'pending',
      roleId: researcherRole.id,
    });

    return { message: '注册成功，请等待管理员审核' };
  }

  async refreshToken(refreshToken: string): Promise<Omit<LoginResponse, 'refreshToken'>> {
    const storedToken = db.refreshTokens.findOne(t => t.token === refreshToken);
    if (!storedToken) {
      throw new UnauthorizedError('刷新令牌无效');
    }

    if (new Date(storedToken.expiresAt) < new Date()) {
      db.refreshTokens.delete(storedToken.id);
      throw new UnauthorizedError('刷新令牌已过期');
    }

    const user = userRepository.findById(storedToken.userId);
    if (!user || user.status !== 'active') {
      throw new UnauthorizedError('用户不存在或未激活');
    }

    const permissions = roleRepository.getRolePermissionNames(user.roleId);
    
    const payload: JWTPayload = {
      userId: user.id,
      username: user.username,
      role: user.role,
      permissions,
    };

    const accessToken = generateAccessToken(payload);

    return {
      accessToken,
      user: userRepository.toUser(user),
      permissions,
    };
  }

  async logout(userId: string): Promise<{ message: string }> {
    const tokens = db.refreshTokens.findWhere(t => t.userId === userId);
    tokens.forEach(t => db.refreshTokens.delete(t.id));
    return { message: '登出成功' };
  }

  async changePassword(userId: string, oldPassword: string, newPassword: string): Promise<{ message: string }> {
    const user = userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('用户不存在');
    }

    const isValid = await bcrypt.compare(oldPassword, user.passwordHash);
    if (!isValid) {
      throw new BadRequestError('原密码错误');
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    userRepository.update(userId, { passwordHash });

    return { message: '密码修改成功' };
  }
}

export const authService = new AuthService();
export default authService;
