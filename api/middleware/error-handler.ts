import { Request, Response, NextFunction } from 'express';
import { serverError, error } from '../utils/response';
import logger from '../utils/logger';

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  logger.error(`${req.method} ${req.path} - ${err.message}`, err);

  if (err.name === 'ZodError') {
    error(res, '请求参数验证失败', 400, err.message);
    return;
  }

  if (err.name === 'UnauthorizedError') {
    error(res, '未授权访问', 401);
    return;
  }

  if (err.name === 'ForbiddenError') {
    error(res, '权限不足', 403);
    return;
  }

  if (err.name === 'NotFoundError') {
    error(res, '资源不存在', 404);
    return;
  }

  if (err.message.includes('duplicate') || err.message.includes('UNIQUE')) {
    error(res, '数据已存在', 409);
    return;
  }

  serverError(res, '服务器内部错误', process.env.NODE_ENV === 'development' ? err.stack : undefined);
};

export class AppError extends Error {
  constructor(
    message: string,
    public statusCode: number = 400,
    public code: string = 'BAD_REQUEST'
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export class NotFoundError extends AppError {
  constructor(message = '资源不存在') {
    super(message, 404, 'NOT_FOUND');
    this.name = 'NotFoundError';
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = '未授权访问') {
    super(message, 401, 'UNAUTHORIZED');
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends AppError {
  constructor(message = '权限不足') {
    super(message, 403, 'FORBIDDEN');
    this.name = 'ForbiddenError';
  }
}

export class BadRequestError extends AppError {
  constructor(message = '请求参数错误') {
    super(message, 400, 'BAD_REQUEST');
    this.name = 'BadRequestError';
  }
}
