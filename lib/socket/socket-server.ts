import { Server as HTTPServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { jwtVerify } from '@/lib/auth/jwt';

let io: SocketIOServer | null = null;

export function initializeSocket(httpServer: HTTPServer): SocketIOServer {
  if (io) return io;

  io = new SocketIOServer(httpServer, {
    cors: {
      origin: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
      methods: ['GET', 'POST'],
    },
    transports: ['websocket', 'polling'],
  });

  // Middleware for authentication
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;

    if (!token) {
      return next(new Error('Authentication error'));
    }

    const decoded = jwtVerify(token);
    if (!decoded) {
      return next(new Error('Invalid token'));
    }

    socket.data.userId = decoded.userId;
    socket.data.username = decoded.username;
    next();
  });

  // Handle connections
  io.on('connection', (socket: Socket) => {
    console.log(`[v0] User connected: ${socket.data.userId}`);

    // Join user to their own room
    socket.join(`user:${socket.data.userId}`);

    // Handle joining a conversation
    socket.on('join-conversation', (conversationId: string) => {
      socket.join(`conversation:${conversationId}`);
      socket.emit('joined-conversation', { conversationId });
    });

    // Handle leaving a conversation
    socket.on('leave-conversation', (conversationId: string) => {
      socket.leave(`conversation:${conversationId}`);
    });

    // Handle typing indicator
    socket.on('user-typing', (conversationId: string) => {
      socket.to(`conversation:${conversationId}`).emit('user-typing', {
        userId: socket.data.userId,
        username: socket.data.username,
      });
    });

    // Handle stop typing
    socket.on('user-stop-typing', (conversationId: string) => {
      socket.to(`conversation:${conversationId}`).emit('user-stop-typing', {
        userId: socket.data.userId,
      });
    });

    // Handle new message (broadcasted by server after DB save)
    socket.on('send-message', (data: {
      conversationId: string;
      content: string;
      messageId: string;
    }) => {
      io?.to(`conversation:${data.conversationId}`).emit('new-message', {
        id: data.messageId,
        content: data.content,
        sender_id: socket.data.userId,
        senderName: socket.data.username,
        created_at: new Date().toISOString(),
        is_edited: false,
      });
    });

    // Handle message edited
    socket.on('edit-message', (data: {
      conversationId: string;
      messageId: string;
      content: string;
    }) => {
      io?.to(`conversation:${data.conversationId}`).emit('message-edited', {
        messageId: data.messageId,
        content: data.content,
        edited_at: new Date().toISOString(),
      });
    });

    // Handle message deleted
    socket.on('delete-message', (data: {
      conversationId: string;
      messageId: string;
    }) => {
      io?.to(`conversation:${data.conversationId}`).emit('message-deleted', {
        messageId: data.messageId,
      });
    });

    // Handle reaction
    socket.on('add-reaction', (data: {
      conversationId: string;
      messageId: string;
      emoji: string;
    }) => {
      io?.to(`conversation:${data.conversationId}`).emit('reaction-added', {
        messageId: data.messageId,
        emoji: data.emoji,
        userId: socket.data.userId,
      });
    });

    // Handle read receipt
    socket.on('message-read', (data: {
      conversationId: string;
      messageId: string;
    }) => {
      io?.to(`conversation:${data.conversationId}`).emit('message-read', {
        messageId: data.messageId,
        userId: socket.data.userId,
      });
    });

    // Handle user online status
    socket.on('user-online', () => {
      io?.emit('user-status-changed', {
        userId: socket.data.userId,
        isOnline: true,
      });
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log(`[v0] User disconnected: ${socket.data.userId}`);
      io?.emit('user-status-changed', {
        userId: socket.data.userId,
        isOnline: false,
      });
    });
  });

  return io;
}

export function getIO(): SocketIOServer {
  if (!io) {
    throw new Error('Socket.IO not initialized');
  }
  return io;
}
