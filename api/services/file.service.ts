import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import fileRepository from '../repositories/file.repository';
import specimenRepository from '../repositories/specimen.repository';
import { config } from '../config';
import { NotFoundError, ForbiddenError, BadRequestError } from '../middleware/error-handler';
import { FileItem, ROLES } from '../../shared/types';

class FileService {
  private storagePath: string;

  constructor() {
    this.storagePath = path.resolve(config.file.storagePath);
    this.ensureStorageDirectory();
  }

  private ensureStorageDirectory(): void {
    if (!fs.existsSync(this.storagePath)) {
      fs.mkdirSync(this.storagePath, { recursive: true });
    }
  }

  async uploadFile(
    file: Express.Multer.File,
    userId: string,
    specimenId?: string
  ): Promise<FileItem> {
    if (!file) {
      throw new BadRequestError('请选择要上传的文件');
    }

    if (specimenId) {
      const specimen = specimenRepository.findById(specimenId);
      if (!specimen) {
        throw new NotFoundError('标本不存在');
      }
    }

    const fileExt = path.extname(file.originalname);
    const fileName = `${uuidv4()}${fileExt}`;
    const filePath = path.join(this.storagePath, fileName);

    await fs.promises.writeFile(filePath, file.buffer);

    const now = new Date().toISOString();
    const entity = fileRepository.create({
      originalName: file.originalname,
      fileName,
      mimeType: file.mimetype,
      size: file.size,
      uploadPath: filePath,
      specimenId,
      uploadedBy: userId,
      uploadedAt: now,
    });

    return fileRepository.toFileItem(entity);
  }

  async getFiles(
    page = 1,
    pageSize = 20,
    specimenId?: string,
    mimeType?: string,
    keyword?: string
  ): Promise<{ items: FileItem[]; total: number; page: number; pageSize: number }> {
    let predicate: ((f: any) => boolean) | undefined;

    if (specimenId || mimeType || keyword) {
      predicate = (f): boolean => {
        let match = true;
        if (specimenId) match = match && f.specimenId === specimenId;
        if (mimeType) match = match && f.mimeType.startsWith(mimeType);
        if (keyword) {
          match = match && f.originalName.toLowerCase().includes(keyword.toLowerCase());
        }
        return match;
      };
    }

    const { items, total } = fileRepository.paginate(page, pageSize, predicate,
      (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
    );

    return {
      items: fileRepository.toFileItems(items),
      total,
      page,
      pageSize,
    };
  }

  async getFileById(id: string): Promise<FileItem> {
    const entity = fileRepository.findById(id);
    if (!entity) {
      throw new NotFoundError('文件不存在');
    }
    return fileRepository.toFileItem(entity);
  }

  async downloadFile(id: string): Promise<{ filePath: string; fileName: string; mimeType: string }> {
    const entity = fileRepository.findById(id);
    if (!entity) {
      throw new NotFoundError('文件不存在');
    }

    if (!fs.existsSync(entity.uploadPath)) {
      throw new NotFoundError('文件已被删除');
    }

    return {
      filePath: entity.uploadPath,
      fileName: entity.originalName,
      mimeType: entity.mimeType,
    };
  }

  async deleteFile(id: string, userId: string, userRole: string): Promise<{ message: string }> {
    const entity = fileRepository.findById(id);
    if (!entity) {
      throw new NotFoundError('文件不存在');
    }

    if (userRole !== ROLES.ADMIN && entity.uploadedBy !== userId) {
      throw new ForbiddenError('无权限删除此文件');
    }

    try {
      if (fs.existsSync(entity.uploadPath)) {
        await fs.promises.unlink(entity.uploadPath);
      }
    } catch (err) {
      console.error('Delete file error:', err);
    }

    fileRepository.delete(id);
    return { message: '文件删除成功' };
  }

  async linkFileToSpecimen(
    fileId: string,
    specimenId: string,
    userId: string,
    userRole: string
  ): Promise<FileItem> {
    const file = fileRepository.findById(fileId);
    if (!file) {
      throw new NotFoundError('文件不存在');
    }

    const specimen = specimenRepository.findById(specimenId);
    if (!specimen) {
      throw new NotFoundError('标本不存在');
    }

    if (userRole !== ROLES.ADMIN && file.uploadedBy !== userId) {
      throw new ForbiddenError('无权限修改此文件');
    }

    const updated = fileRepository.linkToSpecimen(fileId, specimenId);
    if (!updated) {
      throw new NotFoundError('文件不存在');
    }

    return fileRepository.toFileItem(updated);
  }

  async unlinkFileFromSpecimen(
    fileId: string,
    userId: string,
    userRole: string
  ): Promise<FileItem> {
    const file = fileRepository.findById(fileId);
    if (!file) {
      throw new NotFoundError('文件不存在');
    }

    if (userRole !== ROLES.ADMIN && file.uploadedBy !== userId) {
      throw new ForbiddenError('无权限修改此文件');
    }

    const updated = fileRepository.unlinkFromSpecimen(fileId);
    if (!updated) {
      throw new NotFoundError('文件不存在');
    }

    return fileRepository.toFileItem(updated);
  }

  getStorageStats(): { totalFiles: number; totalSize: number } {
    const files = fileRepository.findAll();
    const totalSize = files.reduce((sum, f) => sum + f.size, 0);
    return {
      totalFiles: files.length,
      totalSize,
    };
  }
}

export const fileService = new FileService();
export default fileService;
