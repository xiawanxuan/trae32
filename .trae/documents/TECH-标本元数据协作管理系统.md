## 1. 架构设计

```mermaid
graph TD
    subgraph "前端层 (React 18)"
        A["协作页面"] --> B["状态管理 (Zustand)"]
        C["标本管理"] --> B
        D["文件管理"] --> B
        E["用户中心"] --> B
        F["实时批注 (Socket.IO)"] --> G["WebSocket连接"]
    end
    
    subgraph "网关层 (Nginx)"
        H["反向代理"]
        I["静态资源服务"]
        J["CORS跨域处理"]
    end
    
    subgraph "后端服务层 (Express 4)"
        K["认证控制器"]
        L["标本元数据控制器"]
        M["批注控制器"]
        N["文件控制器"]
        O["用户权限控制器"]
        P["WebSocket服务 (Socket.IO)"]
    end
    
    subgraph "业务逻辑层"
        Q["认证服务"]
        R["标本服务"]
        S["批注服务"]
        T["文件服务"]
        U["权限服务"]
    end
    
    subgraph "数据访问层"
        V["用户Repository"]
        W["标本Repository"]
        X["批注Repository"]
        Y["文件Repository"]
    end
    
    subgraph "数据存储层"
        Z[(PostgreSQL 14)]
        AA["本地文件存储"]
        AB["Redis (会话缓存)"]
    end
    
    B --> H
    G --> H
    H --> K
    H --> L
    H --> M
    H --> N
    H --> O
    H --> P
    
    K --> Q
    L --> R
    M --> S
    N --> T
    O --> U
    P --> S
    
    Q --> V
    R --> W
    S --> X
    T --> Y
    U --> V
    
    V --> Z
    W --> Z
    X --> Z
    Y --> Z
    T --> AA
    Q --> AB
```

## 2. 技术栈说明

### 前端技术栈
- **框架**: React 18 + TypeScript 5
- **构建工具**: Vite 5
- **状态管理**: Zustand 4
- **路由**: React Router v6
- **UI组件**: Ant Design 5 + Tailwind CSS 3
- **HTTP客户端**: Axios
- **实时通信**: Socket.IO Client 4
- **富文本/批注**: 自定义选区批注组件
- **文件预览**: react-pdf + react-image-lightbox

### 后端技术栈
- **运行时**: Node.js 20 + TypeScript 5
- **Web框架**: Express 4
- **实时通信**: Socket.IO 4
- **ORM**: TypeORM 0.3
- **数据库**: PostgreSQL 14
- **缓存**: Redis 7 (ioredis)
- **认证**: JWT (jsonwebtoken) + bcryptjs
- **文件上传**: Multer 1.4
- **权限控制**: CASL + 自定义RBAC中间件
- **日志**: Winston + Morgan

### 开发与部署
- **代码规范**: ESLint + Prettier
- **API文档**: Swagger UI + OpenAPI 3
- **进程管理**: PM2
- **反向代理**: Nginx
- **跨地域访问**: 配置CORS + 支持多域名访问

## 3. 路由定义

### 前端路由
| 路由路径 | 页面名称 | 权限要求 |
|---------|---------|---------|
| `/login` | 登录页 | 公开 |
| `/dashboard` | 仪表盘 | 登录用户 |
| `/specimens` | 标本列表 | 登录用户 |
| `/specimens/new` | 新增标本 | 标本管理员/系统管理员 |
| `/specimens/:id` | 标本详情 | 登录用户 |
| `/specimens/:id/edit` | 编辑标本 | 标本管理员/系统管理员 |
| `/collaboration` | 协作中心 | 登录用户 |
| `/files` | 文件管理 | 登录用户 |
| `/users` | 用户管理 | 系统管理员 |
| `/users/permissions` | 权限配置 | 系统管理员 |
| `/profile` | 个人中心 | 登录用户 |

### 后端API路由
| 方法 | 路径 | 模块 | 权限 |
|------|------|------|------|
| POST | `/api/auth/login` | 认证 | 公开 |
| POST | `/api/auth/register` | 认证 | 公开 |
| POST | `/api/auth/refresh` | 认证 | 登录用户 |
| GET | `/api/users` | 用户管理 | 系统管理员 |
| PUT | `/api/users/:id/role` | 用户管理 | 系统管理员 |
| GET | `/api/specimens` | 标本管理 | 登录用户 |
| POST | `/api/specimens` | 标本管理 | 标本管理员 |
| GET | `/api/specimens/:id` | 标本管理 | 登录用户 |
| PUT | `/api/specimens/:id` | 标本管理 | 标本管理员 |
| DELETE | `/api/specimens/:id` | 标本管理 | 系统管理员 |
| GET | `/api/specimens/:id/annotations` | 批注 | 登录用户 |
| POST | `/api/specimens/:id/annotations` | 批注 | 登录用户 |
| PUT | `/api/annotations/:id` | 批注 | 创建者/管理员 |
| POST | `/api/annotations/:id/reply` | 批注 | 登录用户 |
| POST | `/api/files/upload` | 文件存储 | 登录用户 |
| GET | `/api/files/:id/download` | 文件存储 | 登录用户 |
| DELETE | `/api/files/:id` | 文件存储 | 上传者/管理员 |
| GET | `/api/permissions/roles` | 权限控制 | 系统管理员 |
| PUT | `/api/permissions/roles/:id` | 权限控制 | 系统管理员 |

## 4. API类型定义

```typescript
// 用户相关
interface User {
  id: string;
  username: string;
  email: string;
  role: 'admin' | 'curator' | 'researcher' | 'guest';
  name: string;
  avatar?: string;
  status: 'active' | 'inactive' | 'pending';
  createdAt: string;
  lastLoginAt?: string;
}

interface LoginRequest {
  username: string;
  password: string;
  remember?: boolean;
}

interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
  permissions: string[];
}

// 标本元数据
interface Specimen {
  id: string;
  specimenNo: string;
  name: string;
  scientificName?: string;
  category: string;
  collectionDate: string;
  collectionLocation: {
    country: string;
    province: string;
    city: string;
    coordinates?: { lat: number; lng: number };
  };
  collector: string;
  identifier?: string;
  identificationDate?: string;
  description?: string;
  status: 'draft' | 'pending' | 'approved' | 'archived';
  files: FileItem[];
  annotations: Annotation[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  version: number;
}

interface SpecimenFormData {
  specimenNo: string;
  name: string;
  scientificName?: string;
  category: string;
  collectionDate: string;
  collectionLocation: {
    country: string;
    province: string;
    city: string;
    coordinates?: { lat: number; lng: number };
  };
  collector: string;
  identifier?: string;
  identificationDate?: string;
  description?: string;
}

// 批注
interface Annotation {
  id: string;
  specimenId: string;
  fieldName?: string;
  selectedText?: string;
  startOffset?: number;
  endOffset?: number;
  content: string;
  author: User;
  replies: AnnotationReply[];
  status: 'open' | 'resolved' | 'closed';
  createdAt: string;
  updatedAt: string;
}

interface AnnotationReply {
  id: string;
  content: string;
  author: User;
  createdAt: string;
}

// 文件
interface FileItem {
  id: string;
  originalName: string;
  fileName: string;
  mimeType: string;
  size: number;
  uploadPath: string;
  specimenId?: string;
  uploadedBy: string;
  uploadedAt: string;
}

// 实时消息
interface RealtimeMessage {
  type: 'annotation_created' | 'annotation_updated' | 'user_online' | 'user_typing';
  payload: Annotation | User | { annotationId: string; userId: string };
  timestamp: string;
}

// 通用响应
interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
```

## 5. 后端分层架构

```mermaid
graph TD
    subgraph "入口层"
        A["API路由 (routes/)"]
        B["WebSocket事件 (sockets/)"]
    end
    
    subgraph "中间件层"
        C["JWT认证中间件"]
        D["RBAC权限中间件"]
        E["请求校验中间件"]
        F["错误处理中间件"]
    end
    
    subgraph "控制层 (controllers/)"
        G["AuthController"]
        H["SpecimenController"]
        I["AnnotationController"]
        J["FileController"]
        K["UserController"]
        L["PermissionController"]
    end
    
    subgraph "服务层 (services/)"
        M["AuthService"]
        N["SpecimenService"]
        O["AnnotationService"]
        P["FileService"]
        Q["UserService"]
        R["PermissionService"]
        S["SocketService"]
    end
    
    subgraph "数据层 (repositories/)"
        T["BaseRepository"]
        U["UserRepository"]
        V["SpecimenRepository"]
        W["AnnotationRepository"]
        X["FileRepository"]
    end
    
    subgraph "基础设施"
        Y[(PostgreSQL)]
        Z["Redis缓存"]
        AA["本地文件系统"]
        AB["JWT工具"]
        AC["日志系统"]
    end
    
    A --> C
    A --> D
    A --> E
    C --> G
    D --> G
    E --> G
    
    B --> S
    
    G --> M
    H --> N
    I --> O
    J --> P
    K --> Q
    L --> R
    S --> O
    
    M --> U
    N --> V
    O --> W
    P --> X
    Q --> U
    R --> U
    
    U --> Y
    V --> Y
    W --> Y
    X --> Y
    M --> Z
    P --> AA
    M --> AB
    A --> F
```

## 6. 数据模型

### 6.1 ER图

```mermaid
erDiagram
    USERS ||--o{ SPECIMENS : creates
    USERS ||--o{ ANNOTATIONS : creates
    USERS ||--o{ ANNOTATION_REPLIES : creates
    USERS ||--o{ FILES : uploads
    SPECIMENS ||--o{ ANNOTATIONS : has
    SPECIMENS ||--o{ FILES : has
    ANNOTATIONS ||--o{ ANNOTATION_REPLIES : has
    ROLES ||--o{ USERS : assigned_to
    ROLE_PERMISSIONS }o--|| ROLES : belongs_to
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : assigned_to
    
    USERS {
        uuid id PK
        string username UK
        string email UK
        string password_hash
        string name
        string role_id FK
        string avatar_url
        string status
        datetime last_login_at
        datetime created_at
        datetime updated_at
    }
    
    ROLES {
        uuid id PK
        string name UK
        string description
        datetime created_at
    }
    
    PERMISSIONS {
        uuid id PK
        string name UK
        string resource
        string action
        string description
    }
    
    ROLE_PERMISSIONS {
        uuid id PK
        uuid role_id FK
        uuid permission_id FK
    }
    
    SPECIMENS {
        uuid id PK
        string specimen_no UK
        string name
        string scientific_name
        string category
        date collection_date
        json collection_location
        string collector
        string identifier
        date identification_date
        text description
        string status
        int version
        uuid created_by FK
        datetime created_at
        datetime updated_at
    }
    
    ANNOTATIONS {
        uuid id PK
        uuid specimen_id FK
        string field_name
        string selected_text
        int start_offset
        int end_offset
        text content
        uuid author_id FK
        string status
        datetime created_at
        datetime updated_at
    }
    
    ANNOTATION_REPLIES {
        uuid id PK
        uuid annotation_id FK
        text content
        uuid author_id FK
        datetime created_at
    }
    
    FILES {
        uuid id PK
        string original_name
        string file_name
        string mime_type
        bigint file_size
        string storage_path
        uuid specimen_id FK
        uuid uploaded_by FK
        datetime uploaded_at
    }
```

### 6.2 DDL语句

```sql
-- 角色表
CREATE TABLE roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 权限表
CREATE TABLE permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) UNIQUE NOT NULL,
    resource VARCHAR(50) NOT NULL,
    action VARCHAR(50) NOT NULL,
    description TEXT
);

-- 角色权限关联表
CREATE TABLE role_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role_id UUID REFERENCES roles(id) ON DELETE CASCADE,
    permission_id UUID REFERENCES permissions(id) ON DELETE CASCADE,
    UNIQUE(role_id, permission_id)
);

-- 用户表
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(100) NOT NULL,
    role_id UUID REFERENCES roles(id),
    avatar_url VARCHAR(255),
    status VARCHAR(20) DEFAULT 'pending',
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 标本表
CREATE TABLE specimens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    specimen_no VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(200) NOT NULL,
    scientific_name VARCHAR(200),
    category VARCHAR(100) NOT NULL,
    collection_date DATE NOT NULL,
    collection_location JSONB NOT NULL,
    collector VARCHAR(100) NOT NULL,
    identifier VARCHAR(100),
    identification_date DATE,
    description TEXT,
    status VARCHAR(20) DEFAULT 'draft',
    version INT DEFAULT 1,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 批注表
CREATE TABLE annotations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    specimen_id UUID REFERENCES specimens(id) ON DELETE CASCADE,
    field_name VARCHAR(50),
    selected_text TEXT,
    start_offset INT,
    end_offset INT,
    content TEXT NOT NULL,
    author_id UUID REFERENCES users(id),
    status VARCHAR(20) DEFAULT 'open',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 批注回复表
CREATE TABLE annotation_replies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    annotation_id UUID REFERENCES annotations(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    author_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 文件表
CREATE TABLE files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    original_name VARCHAR(255) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    file_size BIGINT NOT NULL,
    storage_path VARCHAR(500) NOT NULL,
    specimen_id UUID REFERENCES specimens(id) ON DELETE SET NULL,
    uploaded_by UUID REFERENCES users(id),
    uploaded_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 索引
CREATE INDEX idx_specimens_status ON specimens(status);
CREATE INDEX idx_specimens_category ON specimens(category);
CREATE INDEX idx_annotations_specimen ON annotations(specimen_id);
CREATE INDEX idx_files_specimen ON files(specimen_id);

-- 初始化角色数据
INSERT INTO roles (name, description) VALUES
('admin', '系统管理员，拥有所有权限'),
('curator', '标本管理员，负责标本录入和管理'),
('researcher', '研究员，可以浏览和批注标本'),
('guest', '访客，仅可浏览公开标本');

-- 初始化权限数据
INSERT INTO permissions (name, resource, action) VALUES
('user:read', 'user', 'read'),
('user:write', 'user', 'write'),
('user:delete', 'user', 'delete'),
('specimen:read', 'specimen', 'read'),
('specimen:write', 'specimen', 'write'),
('specimen:delete', 'specimen', 'delete'),
('annotation:read', 'annotation', 'read'),
('annotation:write', 'annotation', 'write'),
('annotation:resolve', 'annotation', 'resolve'),
('file:read', 'file', 'read'),
('file:upload', 'file', 'upload'),
('file:delete', 'file', 'delete'),
('permission:read', 'permission', 'read'),
('permission:write', 'permission', 'write');

-- 初始化管理员账号 (密码: admin123)
INSERT INTO users (username, email, password_hash, name, role_id, status)
SELECT 'admin', 'admin@example.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '系统管理员', id, 'active'
FROM roles WHERE name = 'admin';
```
