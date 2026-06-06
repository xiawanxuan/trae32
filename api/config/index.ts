import 'dotenv/config';

export interface DatabaseConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
}

export interface RedisConfig {
  host: string;
  port: number;
  password?: string;
}

export interface JWTConfig {
  secret: string;
  accessExpiresIn: string;
  refreshExpiresIn: string;
}

export interface FileConfig {
  storagePath: string;
  maxFileSize: number;
}

export interface Config {
  nodeEnv: string;
  port: number;
  clientPort: number;
  corsOrigins: string[];
  socketCorsOrigins: string[];
  database: DatabaseConfig;
  redis: RedisConfig;
  jwt: JWTConfig;
  file: FileConfig;
}

const parseCorsOrigins = (origins: string): string[] => {
  return origins.split(',').map(o => o.trim()).filter(Boolean);
};

export const config: Config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3001', 10),
  clientPort: parseInt(process.env.CLIENT_PORT || '5173', 10),
  corsOrigins: parseCorsOrigins(process.env.CORS_ORIGINS || 'http://localhost:5173'),
  socketCorsOrigins: parseCorsOrigins(process.env.SOCKET_CORS_ORIGINS || 'http://localhost:5173'),
  database: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_NAME || 'specimen_db',
  },
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || undefined,
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'specimen-collaboration-super-secret-key-2024',
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '24h',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },
  file: {
    storagePath: process.env.FILE_STORAGE_PATH || './uploads',
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '52428800', 10),
  },
};

export const isDevelopment = () => config.nodeEnv === 'development';
export const isProduction = () => config.nodeEnv === 'production';
