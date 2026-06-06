import { BaseRepository } from './base.repository';
import { db } from '../database/db-context';
import { RoleEntity, PermissionEntity } from '../database/entities';

class RoleRepository extends BaseRepository<RoleEntity> {
  constructor() {
    super(db.roles);
  }

  findByName(name: string): RoleEntity | undefined {
    return this.findOne(r => r.name === name);
  }

  getRolePermissions(roleId: string): PermissionEntity[] {
    const rolePermissions = db.rolePermissions.findWhere(rp => rp.roleId === roleId);
    const permissionIds = rolePermissions.map(rp => rp.permissionId);
    return db.permissions.findWhere(p => permissionIds.includes(p.id));
  }

  getRolePermissionNames(roleId: string): string[] {
    const permissions = this.getRolePermissions(roleId);
    return permissions.map(p => p.name);
  }

  addPermissionToRole(roleId: string, permissionId: string): void {
    const existing = db.rolePermissions.findOne(
      rp => rp.roleId === roleId && rp.permissionId === permissionId
    );
    if (!existing) {
      db.rolePermissions.create({ roleId, permissionId });
    }
  }

  removePermissionFromRole(roleId: string, permissionId: string): boolean {
    const existing = db.rolePermissions.findOne(
      rp => rp.roleId === roleId && rp.permissionId === permissionId
    );
    if (existing) {
      return db.rolePermissions.delete(existing.id);
    }
    return false;
  }

  setRolePermissions(roleId: string, permissionIds: string[]): void {
    const existing = db.rolePermissions.findWhere(rp => rp.roleId === roleId);
    existing.forEach(rp => db.rolePermissions.delete(rp.id));
    permissionIds.forEach(pid => {
      db.rolePermissions.create({ roleId, permissionId: pid });
    });
  }
}

export const roleRepository = new RoleRepository();
export default roleRepository;
