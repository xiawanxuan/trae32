import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import userService from '../services/user.service';
import { success, paginated } from '../utils/response';

const createUserSchema = z.object({
  username: z.string().min(3, '用户名至少3位'),
  email: z.string().email('邮箱格式不正确'),
  password: z.string().min(6, '密码至少6位'),
  name: z.string().min(1, '姓名不能为空'),
  role: z.enum(['admin', 'curator', 'researcher', 'guest']),
});

const updateUserSchema = z.object({
  username: z.string().min(3, '用户名至少3位').optional(),
  email: z.string().email('邮箱格式不正确').optional(),
  name: z.string().min(1, '姓名不能为空').optional(),
  role: z.enum(['admin', 'curator', 'researcher', 'guest']).optional(),
  status: z.enum(['active', 'inactive', 'pending']).optional(),
});

const roleSchema = z.object({
  role: z.enum(['admin', 'curator', 'researcher', 'guest']),
});

const statusSchema = z.object({
  status: z.enum(['active', 'inactive', 'pending']),
});

export const getUsers = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await userService.getUsers(
      parseInt(req.query.page as string) || 1,
      parseInt(req.query.pageSize as string) || 10,
      req.query.role as string,
      req.query.status as string,
      req.query.keyword as string
    );
    paginated(res, result.items, result.total, result.page, result.pageSize);
  } catch (err) {
    next(err);
  }
};

export const getUserById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await userService.getUserById(req.params.id);
    success(res, result);
  } catch (err) {
    next(err);
  }
};

export const createUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const validated = createUserSchema.parse(req.body) as any;
    const result = await userService.createUser(validated);
    success(res, result, '用户创建成功', 201);
  } catch (err) {
    next(err);
  }
};

export const updateUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const validated = updateUserSchema.parse(req.body);
    const result = await userService.updateUser(req.params.id, validated);
    success(res, result, '用户更新成功');
  } catch (err) {
    next(err);
  }
};

export const updateUserRole = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const validated = roleSchema.parse(req.body);
    const result = await userService.updateUserRole(req.params.id, validated.role);
    success(res, result, '角色更新成功');
  } catch (err) {
    next(err);
  }
};

export const updateUserStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const validated = statusSchema.parse(req.body);
    const result = await userService.updateUserStatus(req.params.id, validated.status);
    success(res, result, '状态更新成功');
  } catch (err) {
    next(err);
  }
};

export const deleteUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await userService.deleteUser(req.params.id);
    success(res, result, '用户删除成功');
  } catch (err) {
    next(err);
  }
};

export const getRoles = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = userService.getRoles();
    success(res, result);
  } catch (err) {
    next(err);
  }
};
