import { Router } from 'express';
import multer from 'multer';
import { config } from '../config';
import {
  uploadFile,
  getFiles,
  getFileById,
  downloadFile,
  deleteFile,
  linkFileToSpecimen,
  unlinkFileFromSpecimen,
  getStorageStats,
} from '../controllers/file.controller';
import { authMiddleware } from '../middleware/auth';
import { permission } from '../middleware/rbac';

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: config.file.maxFileSize,
  },
});

const router = Router();

router.get('/stats', authMiddleware, permission.fileRead, getStorageStats);
router.get('/', authMiddleware, permission.fileRead, getFiles);
router.get('/:id', authMiddleware, permission.fileRead, getFileById);
router.get('/:id/download', authMiddleware, permission.fileRead, downloadFile);
router.post('/upload', authMiddleware, permission.fileUpload, upload.single('file'), uploadFile);
router.delete('/:id', authMiddleware, permission.fileDelete, deleteFile);
router.patch('/:id/link', authMiddleware, permission.fileUpload, linkFileToSpecimen);
router.patch('/:id/unlink', authMiddleware, permission.fileUpload, unlinkFileFromSpecimen);

export default router;
