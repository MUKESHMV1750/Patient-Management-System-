import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { readChatStore, writeChatStore, getUserPermission } from '../services/chatStore.js';
import { readLocalUsers } from '../controllers/auth.controller.js';

let ioInstance = null;
// Map<userId, Set<socketId>>
const onlineSockets = new Map();

export function getIo() {
  return ioInstance;
}

export function isUserSocketConnected(userId) {
  const set = onlineSockets.get(userId);
  return Boolean(set && set.size > 0);
}

export function getOnlinePresenceSnapshot() {
  const store = readChatStore();
  const users = readLocalUsers();
  const statusMap = {};

  users.forEach((u) => {
    const connected = isUserSocketConnected(u.id);
    if (u.role === 'doctor') {
      const manual = store.doctorAvailability?.[u.id];
      // Doctor can explicitly toggle offline, or be online when connected/enabled
      statusMap[u.id] = manual === 'offline' ? 'offline' : connected || manual === 'online' ? 'online' : 'offline';
    } else {
      statusMap[u.id] = connected ? 'online' : 'offline';
    }
  });

  return statusMap;
}

export function broadcastPresence() {
  if (!ioInstance) return;
  ioInstance.emit('presence:update', getOnlinePresenceSnapshot());
}

export function emitToConversation(conversationId, event, payload) {
  if (!ioInstance) return;
  ioInstance.to(`conv:${conversationId}`).emit(event, payload);
}

export function emitToUser(userId, event, payload) {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${userId}`).emit(event, payload);
}

export function emitToAdmins(event, payload) {
  if (!ioInstance) return;
  ioInstance.to('role:admin').emit(event, payload);
}

function canAccessConversation(conv, user) {
  if (!conv || !user) return false;
  if (user.role === 'admin') return true;
  if (user.role === 'doctor') return conv.doctor_id === user.sub;
  return conv.patient_id === user.sub;
}

export function initChatSocket(httpServer, allowedOrigins) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      credentials: true,
    },
  });

  // Authenticate every socket handshake via JWT
  ioInstance.use((socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization?.startsWith('Bearer ')
          ? socket.handshake.headers.authorization.slice(7)
          : null);
      if (!token) {
        return next(new Error('Authentication required'));
      }
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret_jwt_fallback_key');
      socket.user = decoded;
      return next();
    } catch (err) {
      return next(new Error('Invalid or expired authentication token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const user = socket.user;
    const userId = user.sub;

    if (!onlineSockets.has(userId)) {
      onlineSockets.set(userId, new Set());
    }
    onlineSockets.get(userId).add(socket.id);

    socket.join(`user:${userId}`);
    if (user.role) socket.join(`role:${user.role}`);

    // Auto-join authorized conversation rooms and upgrade pending 'sent' -> 'delivered'
    const store = readChatStore();
    let storeDirty = false;

    store.conversations.forEach((conv) => {
      if (canAccessConversation(conv, user)) {
        socket.join(`conv:${conv.id}`);
      }
    });

    store.messages.forEach((msg) => {
      if (msg.sender_id !== userId && msg.delivery_status === 'sent') {
        const conv = store.conversations.find((c) => c.id === msg.conversation_id);
        if (conv && canAccessConversation(conv, user)) {
          msg.delivery_status = 'delivered';
          storeDirty = true;
          ioInstance.to(`conv:${conv.id}`).emit('message:status', {
            conversationId: conv.id,
            messageIds: [msg.id],
            status: 'delivered',
          });
        }
      }
    });

    if (storeDirty) {
      writeChatStore(store);
    }

    // Send presence snapshot to newly connected user and broadcast update
    broadcastPresence();

    socket.on('conversation:join', ({ conversationId }) => {
      const currentStore = readChatStore();
      const conv = currentStore.conversations.find((c) => c.id === conversationId);
      if (canAccessConversation(conv, user)) {
        socket.join(`conv:${conversationId}`);
      }
    });

    socket.on('conversation:leave', ({ conversationId }) => {
      if (conversationId) socket.leave(`conv:${conversationId}`);
    });

    socket.on('typing:start', ({ conversationId }) => {
      if (!conversationId) return;
      const currentStore = readChatStore();
      const conv = currentStore.conversations.find((c) => c.id === conversationId);
      if (!canAccessConversation(conv, user)) return;
      socket.to(`conv:${conversationId}`).emit('typing:update', {
        conversationId,
        userId,
        name: user.name,
        role: user.role,
        isTyping: true,
      });
    });

    socket.on('typing:stop', ({ conversationId }) => {
      if (!conversationId) return;
      const currentStore = readChatStore();
      const conv = currentStore.conversations.find((c) => c.id === conversationId);
      if (!canAccessConversation(conv, user)) return;
      socket.to(`conv:${conversationId}`).emit('typing:update', {
        conversationId,
        userId,
        name: user.name,
        role: user.role,
        isTyping: false,
      });
    });

    socket.on('message:read', ({ conversationId }) => {
      if (!conversationId) return;
      const currentStore = readChatStore();
      const conv = currentStore.conversations.find((c) => c.id === conversationId);
      if (!canAccessConversation(conv, user)) return;

      const updatedIds = [];
      currentStore.messages.forEach((m) => {
        if (m.conversation_id === conversationId && m.sender_id !== userId) {
          if (!Array.isArray(m.read_by)) m.read_by = [];
          if (!m.read_by.includes(userId)) {
            m.read_by.push(userId);
          }
          if (m.delivery_status !== 'read') {
            m.delivery_status = 'read';
            updatedIds.push(m.id);
          }
        }
      });

      if (updatedIds.length > 0) {
        writeChatStore(currentStore);
        ioInstance.to(`conv:${conversationId}`).emit('message:status', {
          conversationId,
          messageIds: updatedIds,
          status: 'read',
          readBy: userId,
        });
        emitToUser(conv.patient_id, 'conversation:refresh', { conversationId });
        if (conv.doctor_id) emitToUser(conv.doctor_id, 'conversation:refresh', { conversationId });
        emitToAdmins('conversation:refresh', { conversationId });
      }
    });

    socket.on('doctor:availability', ({ status }) => {
      if (user.role !== 'doctor' && user.role !== 'admin') return;
      const currentStore = readChatStore();
      currentStore.doctorAvailability[userId] = status === 'offline' ? 'offline' : 'online';
      writeChatStore(currentStore);
      broadcastPresence();
    });

    socket.on('disconnect', () => {
      const set = onlineSockets.get(userId);
      if (set) {
        set.delete(socket.id);
        if (set.size === 0) {
          onlineSockets.delete(userId);
        }
      }
      broadcastPresence();
    });
  });

  return ioInstance;
}
