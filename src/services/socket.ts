import { io, Socket } from 'socket.io-client';
import { RealtimeMessage, OnlineUser, Annotation, TypingIndicator } from '@shared/types';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001';

class SocketService {
  private socket: Socket | null = null;
  private messageHandlers: Map<string, ((data: RealtimeMessage) => void)[]> = new Map();
  private connectionPromise: Promise<void> | null = null;
  private currentSpecimenRoom: string | null = null;

  connect(token: string): Promise<void> {
    if (this.connectionPromise) {
      return this.connectionPromise;
    }

    this.connectionPromise = new Promise((resolve, reject) => {
      this.socket = io(SOCKET_URL, {
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
      });

      this.socket.on('connect', () => {
        console.log('WebSocket connected');
        resolve();
      });

      this.socket.on('connect_error', (error) => {
        console.error('WebSocket connection error:', error);
        reject(error);
        this.connectionPromise = null;
      });

      this.socket.on('disconnect', () => {
        console.log('WebSocket disconnected');
        this.connectionPromise = null;
      });

      this.socket.on('realtime_message', (message: RealtimeMessage) => {
        this.handleMessage(message);
      });
    });

    return this.connectionPromise;
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.connectionPromise = null;
      this.messageHandlers.clear();
    }
  }

  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  private handleMessage(message: RealtimeMessage): void {
    const handlers = this.messageHandlers.get(message.type) || [];
    handlers.forEach(handler => handler(message));
    
    const allHandlers = this.messageHandlers.get('*') || [];
    allHandlers.forEach(handler => handler(message));
  }

  onMessage<T>(type: string, handler: (data: RealtimeMessage<T>) => void): () => void {
    if (!this.messageHandlers.has(type)) {
      this.messageHandlers.set(type, []);
    }
    const handlers = this.messageHandlers.get(type)!;
    handlers.push(handler as any);
    
    return () => {
      const idx = handlers.indexOf(handler as any);
      if (idx > -1) {
        handlers.splice(idx, 1);
      }
    };
  }

  onAnnotationCreated(handler: (annotation: Annotation) => void): () => void {
    return this.onMessage<Annotation>('annotation_created', (msg) => handler(msg.payload));
  }

  onAnnotationUpdated(handler: (annotation: Annotation) => void): () => void {
    return this.onMessage<Annotation>('annotation_updated', (msg) => handler(msg.payload));
  }

  onAnnotationReply(handler: (annotation: Annotation) => void): () => void {
    return this.onMessage<Annotation>('annotation_reply', (msg) => handler(msg.payload));
  }

  onUserOnline(handler: (user: OnlineUser) => void): () => void {
    return this.onMessage<OnlineUser>('user_online', (msg) => handler(msg.payload));
  }

  onUserOffline(handler: (data: { userId: string }) => void): () => void {
    return this.onMessage<{ userId: string }>('user_offline', (msg) => handler(msg.payload));
  }

  onOnlineUsers(handler: (users: OnlineUser[]) => void): () => void {
    return this.onMessage<OnlineUser[]>('online_users', (msg) => handler(msg.payload));
  }

  onUserTyping(handler: (data: TypingIndicator) => void): () => void {
    return this.onMessage<TypingIndicator>('user_typing', (msg) => handler(msg.payload));
  }

  onUserStopTyping(handler: (data: { annotationId: string; userId: string }) => void): () => void {
    return this.onMessage<{ annotationId: string; userId: string }>('user_stop_typing', (msg) => handler(msg.payload));
  }

  joinSpecimen(specimenId: string): void {
    if (this.currentSpecimenRoom === specimenId) {
      return;
    }
    
    if (this.currentSpecimenRoom) {
      this.socket?.emit('leave_specimen', this.currentSpecimenRoom);
    }
    
    this.currentSpecimenRoom = specimenId;
    this.socket?.emit('join_specimen', specimenId);
  }

  leaveSpecimen(specimenId: string): void {
    if (this.currentSpecimenRoom === specimenId) {
      this.currentSpecimenRoom = null;
    }
    this.socket?.emit('leave_specimen', specimenId);
  }

  getCurrentSpecimenRoom(): string | null {
    return this.currentSpecimenRoom;
  }

  isInSpecimenRoom(specimenId: string): boolean {
    return this.currentSpecimenRoom === specimenId;
  }

  clearCurrentRoom(): void {
    if (this.currentSpecimenRoom) {
      this.socket?.emit('leave_specimen', this.currentSpecimenRoom);
      this.currentSpecimenRoom = null;
    }
  }

  sendTyping(data: { specimenId: string; annotationId: string; isTyping: boolean }): void {
    this.socket?.emit('typing', data);
  }

  sendStopTyping(data: { specimenId: string; annotationId: string }): void {
    this.socket?.emit('stop_typing', data);
  }

  sendNewAnnotation(data: { specimenId: string; annotation: Annotation }): void {
    this.socket?.emit('new_annotation', data);
  }

  sendUpdateAnnotation(data: { specimenId: string; annotation: Annotation }): void {
    this.socket?.emit('update_annotation', data);
  }

  sendNewReply(data: { specimenId: string; annotationId: string; reply: unknown }): void {
    this.socket?.emit('new_reply', data);
  }

  getSocket(): Socket | null {
    return this.socket;
  }
}

export const socketService = new SocketService();
export default socketService;
