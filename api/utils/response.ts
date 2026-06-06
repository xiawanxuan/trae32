import { Response } from 'express';
import { ApiResponse } from '../../shared/types';

export const success = <T>(res: Response, data: T, message = 'success', code = 200): Response => {
  return res.status(code).json({
    code: 0,
    message,
    data,
  } as ApiResponse<T>);
};

export const error = (res: Response, message: string, code = 400, details?: unknown): Response => {
  return res.status(code).json({
    code,
    message,
    data: details || null,
  } as ApiResponse);
};

export const unauthorized = (res: Response, message = '未授权访问'): Response => {
  return error(res, message, 401);
};

export const forbidden = (res: Response, message = '权限不足'): Response => {
  return error(res, message, 403);
};

export const notFound = (res: Response, message = '资源不存在'): Response => {
  return error(res, message, 404);
};

export const serverError = (res: Response, message = '服务器内部错误', details?: unknown): Response => {
  return error(res, message, 500, details);
};

export const paginated = <T>(
  res: Response, 
  items: T[], 
  total: number, 
  page: number, 
  pageSize: number
): Response => {
  return success(res, {
    items,
    total,
    page,
    pageSize,
  });
};
