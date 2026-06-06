import { Router } from 'express';
import {
  getAnnotationsBySpecimen,
  getAnnotationById,
  createAnnotation,
  updateAnnotation,
  updateAnnotationStatus,
  addReply,
  deleteAnnotation,
  getRecentAnnotations,
} from '../controllers/annotation.controller';
import { authMiddleware } from '../middleware/auth';
import { permission } from '../middleware/rbac';

const router = Router();

router.get('/recent', authMiddleware, permission.annotationRead, getRecentAnnotations);
router.get('/specimen/:specimenId', authMiddleware, permission.annotationRead, getAnnotationsBySpecimen);
router.get('/:id', authMiddleware, permission.annotationRead, getAnnotationById);
router.post('/specimen/:specimenId', authMiddleware, permission.annotationWrite, createAnnotation);
router.put('/:id', authMiddleware, permission.annotationWrite, updateAnnotation);
router.patch('/:id/status', authMiddleware, permission.annotationResolve, updateAnnotationStatus);
router.post('/:id/reply', authMiddleware, permission.annotationWrite, addReply);
router.delete('/:id', authMiddleware, permission.annotationWrite, deleteAnnotation);

export default router;
