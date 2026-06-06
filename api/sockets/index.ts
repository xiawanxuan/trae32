import { Server as HTTPServer } from 'http';
import { Server, Socket } from 'socket.io';
import { config } from '../config';
import { verifyToken, JWTPayload } from '../utils/jwt';
import { OnlineUser, RealtimeMessage, TypingIndicator, Annotation } from '../../shared/types';
import annotationService from '../services/annotation.service';
import userRepository from '../repositories/user.repository';

interface AuthenticatedSocket extends Socket {
  user?: JWTPayload;
}

const onlineUsers = new Map<string, OnlineUser>();

export const initSocketIO = (httpServer: HTTPServer): Server => {
  const io = new Server(httpServer, {
    cors: {
      origin: config.socketCorsOrigins,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.use((socket: AuthenticatedSocket, next) => {
    const token = socket.handshake.auth.token || socket.handshake.headers['authorization'];
    
    if (!token) {
      next(new Error('未授权'));
      return;
    }

    const tokenStr = token.startsWith('Bearer ') ? token.slice(7) : token;
    const payload = verifyToken(tokenStr);
    
    if (!payload) {
      next(new Error('令牌无效'));
      return;
    }

    socket.user = payload;
    next();
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    if (!socket.user) return;

    const user = userRepository.findById(socket.user.userId);
    if (!user) return;

    const onlineUser: OnlineUser = {
      userId: socket.user.userId,
      userName: user.name,
      role: socket.user.role,
      socketId: socket.id,
      joinedAt: new Date().toISOString(),
    };

    onlineUsers.set(socket.user.userId, onlineUser);
    io.emit('user_online', onlineUser);
    io.emit('online_users', Array.from(onlineUsers.values()));

    socket.join('specimens');

    socket.on('join_specimen', (specimenId: string) => {
      socket.join(`specimen:${specimenId}`);
    });

    socket.on('leave_specimen', (specimenId: string) => {
      socket.leave(`specimen:${specimenId}`);
    });

    socket.on('typing', (data: { specimenId: string; annotationId: string; isTyping: boolean }) => {
      socket.to(`specimen:${data.specimenId}`).emit('user_typing', {
        ...data,
        userId: socket.user!.userId,
        userName: onlineUser.userName,
        specimenId: data.specimenId,
      });
    });

    socket.on('stop_typing', (data: { specimenId: string; annotationId: string }) => {
      socket.to(`specimen:${data.specimenId}`).emit('user_stop_typing', {
        annotationId: data.annotationId,
        userId: socket.user!.userId,
        specimenId: data.specimenId,
      });
    });

    socket.on('new_annotation', async (data: { specimenId: string; annotation: Annotation }) => {
      const message: RealtimeMessage<Annotation> = {
        type: 'annotation_created',
        payload: data.annotation,
        timestamp: new Date().toISOString(),
      };
      io.to(`specimen:${data.specimenId}`).emit('realtime_message', message);
      io.to('specimens').emit('realtime_message', message);
    });

    socket.on('update_annotation', async (data: { specimenId: string; annotation: Annotation }) => {
      const message: RealtimeMessage<Annotation> = {
        type: 'annotation_updated',
        payload: data.annotation,
        timestamp: new Date().toISOString(),
      };
      io.to(`specimen:${data.specimenId}`).emit('realtime_message', message);
    });

    socket.on('new_reply', async (data: { specimenId: string; annotationId: string; reply: unknown }) => {
      try {
        const annotation = await annotationService.getAnnotationById(data.annotationId);
        const message: RealtimeMessage<Annotation> = {
          type: 'annotation_reply',
          payload: annotation,
          timestamp: new Date().toISOString(),
        };
        io.to(`specimen:${data.specimenId}`).emit('realtime_message', message);
      } catch (err) {
        console.error('Socket new_reply error:', err);
      }
    });

    socket.on('disconnect', () => {
      if (socket.user) {
        onlineUsers.delete(socket.user.userId);
        io.emit('user_offline', { userId: socket.user.userId });
        io.emit('online_users', Array.from(onlineUsers.values()));
      }
    });
  });

  return io;
};

export const getOnlineUsers = (): OnlineUser[] => {
  return Array.from(onlineUsers.values());
};

export const broadcastAnnotationUpdate = (io: Server, specimenId: string, annotation: Annotation): void => {
  const message: RealtimeMessage<Annotation> = {
    type: 'annotation_updated',
    payload: annotation,
    timestamp: new Date().toISOString(),
  };
  io.to(`specimen:${specimenId}`).emit('realtime_message', message);
};

export const broadcastNewAnnotation = (io: Server, specimenId: string, annotation: Annotation): void => {
  const message: RealtimeMessage<Annotation> = {
    type: 'annotation_created',
    payload: annotation,
    timestamp: new Date().toISOString(),
  };
  io.to(`specimen:${specimenId}`).emit('realtime_message', message);
  io.to('specimens').emit('realtime_message', message);
};
