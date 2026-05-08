const http = require('http');
const socketIo = require('socket.io');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const PORT = process.env.SOCKET_PORT || 3001;

const server = http.createServer();
const io = socketIo(server, {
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

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    socket.data.userId = decoded.userId;
    socket.data.username = decoded.username;
    socket.data.email = decoded.email;
    next();
  } catch (error) {
    next(new Error('Invalid token'));
  }
});

// Track online users
const onlineUsers = new Map();

// Handle connections
io.on('connection', (socket) => {
  console.log(`[Socket.IO] User connected: ${socket.data.userId} (${socket.data.username})`);
  
  // Track online user
  onlineUsers.set(socket.data.userId, {
    username: socket.data.username,
    socketId: socket.id,
  });

  // Broadcast user online
  io.emit('user-status-changed', {
    userId: socket.data.userId,
    isOnline: true,
    username: socket.data.username,
  });

  // Join user to their own room
  socket.join(`user:${socket.data.userId}`);

  // Handle joining a conversation
  socket.on('join-conversation', (conversationId) => {
    socket.join(`conversation:${conversationId}`);
    socket.emit('joined-conversation', { conversationId });
    console.log(`[Socket.IO] User ${socket.data.username} joined conversation ${conversationId}`);
  });

  // Handle leaving a conversation
  socket.on('leave-conversation', (conversationId) => {
    socket.leave(`conversation:${conversationId}`);
    console.log(`[Socket.IO] User ${socket.data.username} left conversation ${conversationId}`);
  });

  // Handle typing indicator
  socket.on('user-typing', (conversationId) => {
    socket.to(`conversation:${conversationId}`).emit('user-typing', {
      userId: socket.data.userId,
      username: socket.data.username,
    });
  });

  // Handle stop typing
  socket.on('user-stop-typing', (conversationId) => {
    socket.to(`conversation:${conversationId}`).emit('user-stop-typing', {
      userId: socket.data.userId,
    });
  });

  // Handle new message (broadcasted by client after DB save)
  socket.on('send-message', (data) => {
    io.to(`conversation:${data.conversationId}`).emit('new-message', {
      id: data.messageId,
      content: data.content,
      sender_id: socket.data.userId,
      senderName: socket.data.username,
      senderAvatar: data.senderAvatar,
      created_at: new Date().toISOString(),
      is_edited: false,
    });
  });

  // Handle message edited
  socket.on('edit-message', (data) => {
    io.to(`conversation:${data.conversationId}`).emit('message-edited', {
      messageId: data.messageId,
      content: data.content,
      edited_at: new Date().toISOString(),
    });
  });

  // Handle message deleted
  socket.on('delete-message', (data) => {
    io.to(`conversation:${data.conversationId}`).emit('message-deleted', {
      messageId: data.messageId,
    });
  });

  // Handle reaction
  socket.on('add-reaction', (data) => {
    io.to(`conversation:${data.conversationId}`).emit('reaction-added', {
      messageId: data.messageId,
      emoji: data.emoji,
      userId: socket.data.userId,
      username: socket.data.username,
    });
  });

  // Handle remove reaction
  socket.on('remove-reaction', (data) => {
    io.to(`conversation:${data.conversationId}`).emit('reaction-removed', {
      messageId: data.messageId,
      emoji: data.emoji,
      userId: socket.data.userId,
    });
  });

  // Handle read receipt
  socket.on('message-read', (data) => {
    io.to(`conversation:${data.conversationId}`).emit('message-read', {
      messageId: data.messageId,
      userId: socket.data.userId,
      username: socket.data.username,
    });
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log(`[Socket.IO] User disconnected: ${socket.data.userId}`);
    
    // Remove from online users
    onlineUsers.delete(socket.data.userId);

    // Broadcast user offline
    io.emit('user-status-changed', {
      userId: socket.data.userId,
      isOnline: false,
    });
  });

  // Handle connection error
  socket.on('error', (error) => {
    console.error(`[Socket.IO] Error from ${socket.data.userId}:`, error);
  });
});

// Get online users endpoint
io.of('/').use((socket, next) => {
  // Allow non-authenticated requests for status info
  next();
});

// Start server
server.listen(PORT, () => {
  console.log(`[Socket.IO] Server listening on port ${PORT}`);
  console.log(`[Socket.IO] Environment: ${process.env.NODE_ENV}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('[Socket.IO] SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('[Socket.IO] Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('[Socket.IO] SIGINT received, shutting down gracefully');
  server.close(() => {
    console.log('[Socket.IO] Server closed');
    process.exit(0);
  });
});

module.exports = server;
