import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import fileService from '../services/file.service';
import { success, paginated } from '../utils/response';

const linkSchema = z.object({
  specimenId: z.string().min(1, '标本ID不能为空'),
});

export const uploadFile = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ code: 401, message: '未登录' });
      return;
    }
    const specimenId = req.body.specimenId as string | undefined;
    const result = await fileService.uploadFile(req.file!, req.user.userId, specimenId);
    success(res, result, '文件上传成功', 201);
  } catch (err) {
    next(err);
  }
};

export const getFiles = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await fileService.getFiles(
      parseInt(req.query.page as string) || 1,
      parseInt(req.query.pageSize as string) || 20,
      req.query.specimenId as string,
      req.query.mimeType as string,
      req.query.keyword as string
    );
    paginated(res, result.items, result.total, result.page, result.pageSize);
  } catch (err) {
    next(err);
  }
};

export const getFileById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await fileService.getFileById(req.params.id);
    success(res, result);
  } catch (err) {
    next(err);
  }
};

export const downloadFile = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await fileService.downloadFile(req.params.id);
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(result.fileName)}"`);
    res.setHeader('Content-Type', result.mimeType);
    res.download(result.filePath, result.fileName);
  } catch (err) {
    next(err);
  }
};

export const deleteFile = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ code: 401, message: '未登录' });
      return;
    }
    const result = await fileService.deleteFile(
      req.params.id,
      req.user.userId,
      req.user.role
    );
    success(res, result, '文件删除成功');
  } catch (err) {
    next(err);
  }
};

export const linkFileToSpecimen = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ code: 401, message: '未登录' });
      return;
    }
    const validated = linkSchema.parse(req.body);
    const result = await fileService.linkFileToSpecimen(
      req.params.id,
      validated.specimenId,
      req.user.userId,
      req.user.role
    );
    success(res, result, '关联成功');
  } catch (err) {
    next(err);
  }
};

export const unlinkFileFromSpecimen = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ code: 401, message: '未登录' });
      return;
    }
    const result = await fileService.unlinkFileFromSpecimen(
      req.params.id,
      req.user.userId,
      req.user.role
    );
    success(res, result, '取消关联成功');
  } catch (err) {
    next(err);
  }
};

export const getStorageStats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = fileService.getStorageStats();
    success(res, result);
  } catch (err) {
    next(err);
  }
};
