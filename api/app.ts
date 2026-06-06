import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { config } from './config';
import logger from './utils/logger';
import { errorHandler } from './middleware/error-handler';
import authRoutes from './routes/auth.routes';
import specimenRoutes from './routes/specimen.routes';
import annotationRoutes from './routes/annotation.routes';
import fileRoutes from './routes/file.routes';
import userRoutes from './routes/user.routes';
import { success } from './utils/response';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: config.corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: '请求过于频繁，请稍后再试',
});
app.use('/api', limiter);

app.use(morgan('combined', { stream: { write: (message) => logger.info(message.trim()) } }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.get('/api/health', (req, res) => {
  success(res, {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: config.nodeEnv,
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/specimens', specimenRoutes);
app.use('/api/annotations', annotationRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/users', userRoutes);

app.use(errorHandler);

app.use('*', (req, res) => {
  res.status(404).json({
    code: 404,
    message: `路由不存在: ${req.method} ${req.originalUrl}`,
    data: null,
  });
});

export default app;
