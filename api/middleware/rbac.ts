import { Request, Response, NextFunction } from 'express';
import { forbidden } from '../utils/response';
import { PERMISSIONS, ROLES } from '../../shared/types';

export const requirePermission = (permission: string) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      forbidden(res, '需要登录');
      return;
    }

    if (req.user.role === ROLES.ADMIN) {
      next();
      return;
    }

    if (!req.user.permissions.includes(permission)) {
      forbidden(res, `缺少权限: ${permission}`);
      return;
    }

    next();
  };
};

export const requireRole = (roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      forbidden(res, '需要登录');
      return;
    }

    if (!roles.includes(req.user.role)) {
      forbidden(res, `需要角色: ${roles.join(', ')}`);
      return;
    }

    next();
  };
};

export const requireCuratorOrAdmin = (req: Request, res: Response, next: NextFunction): void => {
  requireRole([ROLES.ADMIN, ROLES.CURATOR])(req, res, next);
};

export const requireResearcherOrHigher = (req: Request, res: Response, next: NextFunction): void => {
  requireRole([ROLES.ADMIN, ROLES.CURATOR, ROLES.RESEARCHER])(req, res, next);
};

export const permission = {
  userRead: requirePermission(PERMISSIONS.USER_READ),
  userWrite: requirePermission(PERMISSIONS.USER_WRITE),
  userDelete: requirePermission(PERMISSIONS.USER_DELETE),
  specimenRead: requirePermission(PERMISSIONS.SPECIMEN_READ),
  specimenWrite: requirePermission(PERMISSIONS.SPECIMEN_WRITE),
  specimenDelete: requirePermission(PERMISSIONS.SPECIMEN_DELETE),
  annotationRead: requirePermission(PERMISSIONS.ANNOTATION_READ),
  annotationWrite: requirePermission(PERMISSIONS.ANNOTATION_WRITE),
  annotationResolve: requirePermission(PERMISSIONS.ANNOTATION_RESOLVE),
  fileRead: requirePermission(PERMISSIONS.FILE_READ),
  fileUpload: requirePermission(PERMISSIONS.FILE_UPLOAD),
  fileDelete: requirePermission(PERMISSIONS.FILE_DELETE),
  permissionRead: requirePermission(PERMISSIONS.PERMISSION_READ),
  permissionWrite: requirePermission(PERMISSIONS.PERMISSION_WRITE),
};
