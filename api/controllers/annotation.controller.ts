import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import annotationService from '../services/annotation.service';
import { success } from '../utils/response';

const createAnnotationSchema = z.object({
  fieldName: z.string().optional(),
  selectedText: z.string().optional(),
  startOffset: z.number().optional(),
  endOffset: z.number().optional(),
  content: z.string().min(1, '批注内容不能为空'),
});

const updateAnnotationSchema = z.object({
  content: z.string().min(1, '批注内容不能为空'),
  fieldName: z.string().optional(),
  selectedText: z.string().optional(),
  startOffset: z.number().optional(),
  endOffset: z.number().optional(),
});

const replySchema = z.object({
  content: z.string().min(1, '回复内容不能为空'),
});

const statusSchema = z.object({
  status: z.enum(['open', 'resolved', 'closed']),
});

export const getAnnotationsBySpecimen = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await annotationService.getAnnotationsBySpecimenId(req.params.specimenId);
    success(res, result);
  } catch (err) {
    next(err);
  }
};

export const getAnnotationById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await annotationService.getAnnotationById(req.params.id);
    success(res, result);
  } catch (err) {
    next(err);
  }
};

export const createAnnotation = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ code: 401, message: '未登录' });
      return;
    }
    const validated = createAnnotationSchema.parse(req.body) as any;
    const result = await annotationService.createAnnotation(
      req.params.specimenId,
      validated,
      req.user.userId
    );
    success(res, result, '批注创建成功', 201);
  } catch (err) {
    next(err);
  }
};

export const updateAnnotation = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ code: 401, message: '未登录' });
      return;
    }
    const validated = updateAnnotationSchema.parse(req.body);
    const result = await annotationService.updateAnnotation(
      req.params.id,
      validated,
      req.user.userId,
      req.user.role
    );
    success(res, result, '批注更新成功');
  } catch (err) {
    next(err);
  }
};

export const updateAnnotationStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ code: 401, message: '未登录' });
      return;
    }
    const validated = statusSchema.parse(req.body);
    const result = await annotationService.updateAnnotationStatus(
      req.params.id,
      validated.status,
      req.user.userId,
      req.user.role
    );
    success(res, result, '状态更新成功');
  } catch (err) {
    next(err);
  }
};

export const addReply = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ code: 401, message: '未登录' });
      return;
    }
    const validated = replySchema.parse(req.body) as any;
    const result = await annotationService.addReply(
      req.params.id,
      validated,
      req.user.userId
    );
    success(res, result, '回复成功', 201);
  } catch (err) {
    next(err);
  }
};

export const deleteAnnotation = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ code: 401, message: '未登录' });
      return;
    }
    const result = await annotationService.deleteAnnotation(
      req.params.id,
      req.user.userId,
      req.user.role
    );
    success(res, result, '批注删除成功');
  } catch (err) {
    next(err);
  }
};

export const getRecentAnnotations = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const limit = parseInt(req.query.limit as string) || 10;
    const result = await annotationService.getRecentAnnotations(limit);
    success(res, result);
  } catch (err) {
    next(err);
  }
};
