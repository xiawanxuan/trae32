import { Router } from 'express';
import {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  updateUserRole,
  updateUserStatus,
  deleteUser,
  getRoles,
} from '../controllers/user.controller';
import { authMiddleware } from '../middleware/auth';
import { permission } from '../middleware/rbac';

const router = Router();

router.get('/roles', authMiddleware, permission.permissionRead, getRoles);
router.get('/', authMiddleware, permission.userRead, getUsers);
router.get('/:id', authMiddleware, permission.userRead, getUserById);
router.post('/', authMiddleware, permission.userWrite, createUser);
router.put('/:id', authMiddleware, permission.userWrite, updateUser);
router.patch('/:id/role', authMiddleware, permission.permissionWrite, updateUserRole);
router.patch('/:id/status', authMiddleware, permission.userWrite, updateUserStatus);
router.delete('/:id', authMiddleware, permission.userDelete, deleteUser);

export default router;
