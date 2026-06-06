import { MemoryDatabase } from './memory-db';
import {
  UserEntity,
  RoleEntity,
  PermissionEntity,
  RolePermissionEntity,
  SpecimenEntity,
  AnnotationEntity,
  AnnotationReplyEntity,
  FileEntity,
  RefreshTokenEntity,
} from './entities';
import bcrypt from 'bcryptjs';

class DatabaseContext {
  users = new MemoryDatabase<UserEntity>();
  roles = new MemoryDatabase<RoleEntity>();
  permissions = new MemoryDatabase<PermissionEntity>();
  rolePermissions = new MemoryDatabase<RolePermissionEntity>();
  specimens = new MemoryDatabase<SpecimenEntity>();
  annotations = new MemoryDatabase<AnnotationEntity>();
  annotationReplies = new MemoryDatabase<AnnotationReplyEntity>();
  files = new MemoryDatabase<FileEntity>();
  refreshTokens = new MemoryDatabase<RefreshTokenEntity>();

  private initialized = false;

  async initialize(): Promise<void> {
    if (this.initialized) return;

    const passwordHash = await bcrypt.hash('admin123', 10);
    const curatorHash = await bcrypt.hash('curator123', 10);
    const researcherHash = await bcrypt.hash('researcher123', 10);

    const adminRole = this.roles.create({
      name: 'admin',
      displayName: '系统管理员',
      description: '系统管理员，拥有所有权限',
      permissions: [],
    });

    const curatorRole = this.roles.create({
      name: 'curator',
      displayName: '标本管理员',
      description: '标本管理员，负责标本录入和管理',
      permissions: [],
    });

    const researcherRole = this.roles.create({
      name: 'researcher',
      displayName: '研究员',
      description: '研究员，可以浏览和批注标本',
      permissions: [],
    });

    const guestRole = this.roles.create({
      name: 'guest',
      displayName: '访客',
      description: '访客，仅可浏览公开标本',
      permissions: [],
    });

    const allPermissions = [
      { name: 'user:read', resource: 'user', action: 'read' },
      { name: 'user:write', resource: 'user', action: 'write' },
      { name: 'user:delete', resource: 'user', action: 'delete' },
      { name: 'specimen:read', resource: 'specimen', action: 'read' },
      { name: 'specimen:write', resource: 'specimen', action: 'write' },
      { name: 'specimen:delete', resource: 'specimen', action: 'delete' },
      { name: 'annotation:read', resource: 'annotation', action: 'read' },
      { name: 'annotation:write', resource: 'annotation', action: 'write' },
      { name: 'annotation:resolve', resource: 'annotation', action: 'resolve' },
      { name: 'file:read', resource: 'file', action: 'read' },
      { name: 'file:upload', resource: 'file', action: 'upload' },
      { name: 'file:delete', resource: 'file', action: 'delete' },
      { name: 'permission:read', resource: 'permission', action: 'read' },
      { name: 'permission:write', resource: 'permission', action: 'write' },
    ];

    const createdPermissions = allPermissions.map(p => 
      this.permissions.create(p)
    );

    const adminPerms = createdPermissions;
    const curatorPerms = createdPermissions.filter(p => 
      !p.name.startsWith('user:') && 
      !p.name.startsWith('permission:') &&
      p.name !== 'specimen:delete'
    );
    const researcherPerms = createdPermissions.filter(p => 
      p.name.endsWith(':read') || 
      p.name === 'annotation:write' ||
      p.name === 'file:upload'
    );
    const guestPerms = createdPermissions.filter(p => 
      p.name === 'specimen:read' || 
      p.name === 'annotation:read' ||
      p.name === 'file:read'
    );

    adminPerms.forEach(p => {
      this.rolePermissions.create({ roleId: adminRole.id, permissionId: p.id });
    });
    curatorPerms.forEach(p => {
      this.rolePermissions.create({ roleId: curatorRole.id, permissionId: p.id });
    });
    researcherPerms.forEach(p => {
      this.rolePermissions.create({ roleId: researcherRole.id, permissionId: p.id });
    });
    guestPerms.forEach(p => {
      this.rolePermissions.create({ roleId: guestRole.id, permissionId: p.id });
    });

    this.users.create({
      username: 'admin',
      email: 'admin@example.com',
      passwordHash,
      role: 'admin',
      name: '系统管理员',
      status: 'active',
      roleId: adminRole.id,
    });

    this.users.create({
      username: 'curator',
      email: 'curator@example.com',
      passwordHash: curatorHash,
      role: 'curator',
      name: '李标本',
      status: 'active',
      roleId: curatorRole.id,
    });

    this.users.create({
      username: 'researcher',
      email: 'researcher@example.com',
      passwordHash: researcherHash,
      role: 'researcher',
      name: '王研究',
      status: 'active',
      roleId: researcherRole.id,
    });

    const adminUser = this.users.findOne(u => u.username === 'admin');
    if (adminUser) {
      const sampleSpecimens = [
        {
          specimenNo: 'SP-2024-0001',
          name: '银杏叶标本',
          scientificName: 'Ginkgo biloba',
          category: '植物标本',
          collectionDate: '2024-03-15',
          collectionLocation: JSON.stringify({
            country: '中国',
            province: '浙江省',
            city: '杭州市',
            coordinates: { lat: 30.2741, lng: 120.1551 },
          }),
          collector: '李标本',
          identifier: '张教授',
          identificationDate: '2024-03-20',
          description: '采集于杭州西湖边，秋季叶片金黄，完整叶片标本。',
          status: 'approved' as const,
          createdBy: adminUser.id,
          version: 1,
        },
        {
          specimenNo: 'SP-2024-0002',
          name: '蝴蝶标本',
          scientificName: 'Papilio xuthus',
          category: '昆虫标本',
          collectionDate: '2024-04-20',
          collectionLocation: JSON.stringify({
            country: '中国',
            province: '云南省',
            city: '昆明市',
            coordinates: { lat: 25.0389, lng: 102.7183 },
          }),
          collector: '李标本',
          identifier: '陈博士',
          identificationDate: '2024-04-25',
          description: '柑橘凤蝶，翅膀完整，色彩鲜艳。',
          status: 'approved' as const,
          createdBy: adminUser.id,
          version: 1,
        },
        {
          specimenNo: 'SP-2024-0003',
          name: '三叶虫化石',
          scientificName: 'Trilobita',
          category: '化石标本',
          collectionDate: '2024-05-10',
          collectionLocation: JSON.stringify({
            country: '中国',
            province: '山东省',
            city: '临沂市',
            coordinates: { lat: 35.0591, lng: 118.3128 },
          }),
          collector: '李标本',
          identifier: '刘古生物学家',
          identificationDate: '2024-05-15',
          description: '寒武纪三叶虫化石，保存完好，虫体清晰。',
          status: 'pending' as const,
          createdBy: adminUser.id,
          version: 1,
        },
        {
          specimenNo: 'SP-2024-0004',
          name: '紫水晶矿石',
          scientificName: 'Amethyst',
          category: '矿石标本',
          collectionDate: '2024-06-01',
          collectionLocation: JSON.stringify({
            country: '中国',
            province: '江苏省',
            city: '连云港市',
            coordinates: { lat: 34.5962, lng: 119.2217 },
          }),
          collector: '李标本',
          identifier: '赵地质学家',
          identificationDate: '2024-06-05',
          description: '紫水晶晶簇，晶体发育良好，色泽纯正。',
          status: 'draft' as const,
          createdBy: adminUser.id,
          version: 1,
        },
        {
          specimenNo: 'SP-2024-0005',
          name: '东北虎毛发样本',
          scientificName: 'Panthera tigris altaica',
          category: '动物标本',
          collectionDate: '2024-07-12',
          collectionLocation: JSON.stringify({
            country: '中国',
            province: '黑龙江省',
            city: '牡丹江市',
            coordinates: { lat: 44.5567, lng: 129.6464 },
          }),
          collector: '李标本',
          identifier: '孙动物学家',
          identificationDate: '2024-07-18',
          description: '野生东北虎毛发样本，用于DNA分析。',
          status: 'approved' as const,
          createdBy: adminUser.id,
          version: 1,
        },
      ];

      sampleSpecimens.forEach(s => this.specimens.create(s));
    }

    this.initialized = true;
    console.log('Database initialized with sample data');
  }
}

export const db = new DatabaseContext();
export default db;
