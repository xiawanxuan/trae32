import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import authService from '../services/auth.service';
import { success, error } from '../utils/response';

const loginSchema = z.object({
  username: z.string().min(1, '用户名不能为空'),
  password: z.string().min(6, '密码至少6位'),
  remember: z.boolean().optional(),
});

const registerSchema = z.object({
  username: z.string().min(3, '用户名至少3位').max(20, '用户名最多20位'),
  email: z.string().email('邮箱格式不正确'),
  password: z.string().min(6, '密码至少6位'),
  name: z.string().min(1, '姓名不能为空'),
});

const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, '刷新令牌不能为空'),
});

const changePasswordSchema = z.object({
  oldPassword: z.string().min(1, '原密码不能为空'),
  newPassword: z.string().min(6, '新密码至少6位'),
});

export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const validated = loginSchema.parse(req.body) as any;
    const result = await authService.login(validated);
    success(res, result, '登录成功');
  } catch (err) {
    next(err);
  }
};

export const register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const validated = registerSchema.parse(req.body) as any;
    const result = await authService.register(validated);
    success(res, result, '注册成功', 201);
  } catch (err) {
    next(err);
  }
};

export const refreshToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const validated = refreshTokenSchema.parse(req.body);
    const result = await authService.refreshToken(validated.refreshToken);
    success(res, result, '令牌刷新成功');
  } catch (err) {
    next(err);
  }
};

export const logout = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      error(res, '未登录', 401);
      return;
    }
    const result = await authService.logout(req.user.userId);
    success(res, result, '登出成功');
  } catch (err) {
    next(err);
  }
};

export const changePassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      error(res, '未登录', 401);
      return;
    }
    const validated = changePasswordSchema.parse(req.body);
    const result = await authService.changePassword(
      req.user.userId,
      validated.oldPassword,
      validated.newPassword
    );
    success(res, result, '密码修改成功');
  } catch (err) {
    next(err);
  }
};

export const getCurrentUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      error(res, '未登录', 401);
      return;
    }
    success(res, {
      user: {
        id: req.user.userId,
        username: req.user.username,
        role: req.user.role,
      },
      permissions: req.user.permissions,
    }, '获取成功');
  } catch (err) {
    next(err);
  }
};
