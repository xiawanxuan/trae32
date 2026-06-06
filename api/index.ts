import 'dotenv/config';
import { createServer } from 'http';
import app from './app';
import { config } from './config';
import logger from './utils/logger';
import { initSocketIO } from './sockets';
import db from './database/db-context';

const httpServer = createServer(app);

const io = initSocketIO(httpServer);

const startServer = async () => {
  try {
    await db.initialize();
    
    httpServer.listen(config.port, () => {
      logger.info(`
╔══════════════════════════════════════════════════════════════╗
║   标本元数据协作管理系统 - 后端服务已启动                     ║
╠══════════════════════════════════════════════════════════════╣
║   环境: ${config.nodeEnv.padEnd(53)}║
║   服务端口: ${String(config.port).padEnd(49)}║
║   客户端端口: ${String(config.clientPort).padEnd(47)}║
║   API地址: http://localhost:${String(config.port).padEnd(38)}/api ║
║   健康检查: http://localhost:${String(config.port).padEnd(35)}/api/health ║
║   WebSocket: ws://localhost:${String(config.port).padEnd(37)}║
╠══════════════════════════════════════════════════════════════╣
║   测试账号:                                                  ║
║   管理员: admin / admin123                                  ║
║   标本员: curator / curator123                               ║
║   研究员: researcher / researcher123                         ║
╚══════════════════════════════════════════════════════════════╝
      `);
    });
  } catch (error) {
    logger.error('服务器启动失败:', error);
    process.exit(1);
  }
};

startServer();

process.on('uncaughtException', (error) => {
  logger.error('未捕获的异常:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  logger.error('未处理的Promise拒绝:', reason);
  process.exit(1);
});

export { io };
