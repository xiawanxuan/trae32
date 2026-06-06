import { Router } from 'express';
import {
  getSpecimens,
  getSpecimenById,
  createSpecimen,
  updateSpecimen,
  updateSpecimenStatus,
  deleteSpecimen,
  getDashboardStats,
} from '../controllers/specimen.controller';
import { authMiddleware, optionalAuthMiddleware } from '../middleware/auth';
import { permission, requireCuratorOrAdmin } from '../middleware/rbac';

const router = Router();

router.get('/stats', authMiddleware, getDashboardStats);
router.get('/', optionalAuthMiddleware, permission.specimenRead, getSpecimens);
router.get('/:id', optionalAuthMiddleware, permission.specimenRead, getSpecimenById);
router.post('/', authMiddleware, permission.specimenWrite, createSpecimen);
router.put('/:id', authMiddleware, permission.specimenWrite, updateSpecimen);
router.patch('/:id/status', authMiddleware, permission.specimenWrite, updateSpecimenStatus);
router.delete('/:id', authMiddleware, permission.specimenDelete, deleteSpecimen);

export default router;
