import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import specimenService from '../services/specimen.service';
import { success, paginated } from '../utils/response';
import { CollectionLocation } from '../../shared/types';

const collectionLocationSchema = z.object({
  country: z.string().min(1, '国家不能为空'),
  province: z.string().min(1, '省份不能为空'),
  city: z.string().min(1, '城市不能为空'),
  coordinates: z.object({
    lat: z.number(),
    lng: z.number(),
  }).optional(),
}) as any;

const specimenFormSchema = z.object({
  specimenNo: z.string().min(1, '标本编号不能为空'),
  name: z.string().min(1, '标本名称不能为空'),
  scientificName: z.string().optional(),
  category: z.string().min(1, '分类不能为空'),
  collectionDate: z.string().min(1, '采集日期不能为空'),
  collectionLocation: collectionLocationSchema,
  collector: z.string().min(1, '采集人不能为空'),
  identifier: z.string().optional(),
  identificationDate: z.string().optional(),
  description: z.string().optional(),
});

const statusSchema = z.object({
  status: z.enum(['draft', 'pending', 'approved', 'archived']),
});

export const getSpecimens = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const params = {
      page: parseInt(req.query.page as string) || 1,
      pageSize: parseInt(req.query.pageSize as string) || 10,
      keyword: req.query.keyword as string,
      category: req.query.category as string,
      status: req.query.status as string,
      startDate: req.query.startDate as string,
      endDate: req.query.endDate as string,
    };
    
    const result = await specimenService.getSpecimens(params, req.user?.role || 'guest');
    paginated(res, result.items, result.total, result.page, result.pageSize);
  } catch (err) {
    next(err);
  }
};

export const getSpecimenById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await specimenService.getSpecimenById(req.params.id, req.user?.role || 'guest');
    success(res, result);
  } catch (err) {
    next(err);
  }
};

export const createSpecimen = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ code: 401, message: '未登录' });
      return;
    }
    const validated = specimenFormSchema.parse(req.body) as any;
    const result = await specimenService.createSpecimen(validated, req.user.userId);
    success(res, result, '标本创建成功', 201);
  } catch (err) {
    next(err);
  }
};

export const updateSpecimen = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ code: 401, message: '未登录' });
      return;
    }
    const validated = specimenFormSchema.partial().parse(req.body) as any;
    const result = await specimenService.updateSpecimen(
      req.params.id,
      validated,
      req.user.userId,
      req.user.role
    );
    success(res, result, '标本更新成功');
  } catch (err) {
    next(err);
  }
};

export const updateSpecimenStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ code: 401, message: '未登录' });
      return;
    }
    const validated = statusSchema.parse(req.body);
    const result = await specimenService.updateSpecimenStatus(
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

export const deleteSpecimen = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ code: 401, message: '未登录' });
      return;
    }
    const result = await specimenService.deleteSpecimen(req.params.id, req.user.role);
    success(res, result, '标本删除成功');
  } catch (err) {
    next(err);
  }
};

export const getDashboardStats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ code: 401, message: '未登录' });
      return;
    }
    const result = await specimenService.getDashboardStats(req.user.role, req.user.userId);
    success(res, result);
  } catch (err) {
    next(err);
  }
};
