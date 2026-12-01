import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ok, fail } from '../utils/http.js';
import { readLocalUsers } from './auth.controller.js';
import {
  readChatStore,
  writeChatStore,
  getUserPermission,
  syncToSupabase,
  createUuid,
} from '../services/chatStore.js';
import {
  getOnlinePresenceSnapshot,
  isUserSocketConnected,
  broadcastPresence,
  emitToConversation,
  emitToUser,
  emitToAdmins,
  getIo,
} from '../socket/chatSocket.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const CHAT_UPLOAD_DIR = path.resolve(__dirname, '../../uploads/chat');

if (!fs.existsSync(CHAT_UPLOAD_DIR)) {
  fs.mkdirSync(CHAT_UPLOAD_DIR, { recursive: true });
}

function canAccessConversation(conv, user) {
  if (!conv || !user) return false;
  if (user.role === 'admin') return true;
  if (user.role === 'doctor') return conv.doctor_id === user.sub;
  return conv.patient_id === user.sub;
}

function safeUserProfile(u, presenceMap, store) {
  if (!u) return null;
  const perm = getUserPermission(store, u.id);
  return {
    id: u.id,
    name: u.name,
    username: u.username || u.email?.split('@')[0] || '',
    email: u.email,
    role: u.role,
    phone: u.phone || '',
    blood_group: u.blood_group || '',
    specialization: u.specialization || '',
    status: u.status || 'active',
    onlineStatus: presenceMap[u.id] || 'offline',
    permission: perm,
  };
}

function enrichConversation(conv, store, usersById, presenceMap, currentUserId) {
  const patient = usersById.get(conv.patient_id);
  const doctor = conv.doctor_id ? usersById.get(conv.doctor_id) : null;
  const convMessages = store.messages
    .filter((m) => m.conversation_id === conv.id)
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

  const lastMessage = convMessages.length > 0 ? convMessages[convMessages.length - 1] : null;
  const unreadCount = convMessages.filter(
    (m) => m.sender_id !== currentUserId && (!Array.isArray(m.read_by) || !m.read_by.includes(currentUserId))
  ).length;

  return {
    ...conv,
    patient: safeUserProfile(patient, presenceMap, store),
    doctor: safeUserProfile(doctor, presenceMap, store),
    lastMessage,
    unreadCount,
    messageCount: convMessages.length,
  };
}

// GET /api/live-chat/bootstrap (contacts, presence, current user permission, my availability)
export async function getBootstrap(req, res) {
  const store = readChatStore();
  const users = readLocalUsers();
  const presenceMap = getOnlinePresenceSnapshot();

  const doctors = users
    .filter((u) => u.role === 'doctor' && u.status !== 'inactive')
    .map((d) => safeUserProfile(d, presenceMap, store));

  const patients =
    req.user.role === 'admin' || req.user.role === 'doctor'
      ? users.filter((u) => u.role === 'patient').map((p) => safeUserProfile(p, presenceMap, store))
      : [];

  const permission = getUserPermission(store, req.user.sub);
  const myAvailability =
    req.user.role === 'doctor' ? store.doctorAvailability?.[req.user.sub] || 'online' : presenceMap[req.user.sub] || 'online';

  return ok(res, {
    doctors,
    patients,
    presence: presenceMap,
    permission,
    myAvailability,
  });
}

// GET /api/live-chat/conversations?search=...
export async function listConversations(req, res) {
  const store = readChatStore();
  const users = readLocalUsers();
  const usersById = new Map(users.map((u) => [u.id, u]));
  const presenceMap = getOnlinePresenceSnapshot();
  const search = (req.query.search || '').trim().toLowerCase();

  let list = store.conversations
    .filter((c) => canAccessConversation(c, req.user))
    .map((c) => enrichConversation(c, store, usersById, presenceMap, req.user.sub))
    .sort((a, b) => new Date(b.last_message_at || b.created_at) - new Date(a.last_message_at || a.created_at));

  if (search) {
    list = list.filter((c) => {
      const patientMatch =
        c.patient?.name?.toLowerCase().includes(search) ||
        c.patient?.username?.toLowerCase().includes(search);
      const doctorMatch =
        c.doctor?.name?.toLowerCase().includes(search) ||
        c.doctor?.specialization?.toLowerCase().includes(search);
      const lastMsgMatch = c.lastMessage?.body?.toLowerCase().includes(search);
      const anyMsgMatch = store.messages.some(
        (m) => m.conversation_id === c.id && m.body?.toLowerCase().includes(search)
      );
      return patientMatch || doctorMatch || lastMsgMatch || anyMsgMatch;
    });
  }

  const totalUnread = list.reduce((sum, c) => sum + (c.unreadCount || 0), 0);

  return ok(res, {
    items: list,
    totalUnread,
    permission: getUserPermission(store, req.user.sub),
  });
}

// POST /api/live-chat/conversations
export async function createConversation(req, res) {
  const store = readChatStore();
  const users = readLocalUsers();
  const usersById = new Map(users.map((u) => [u.id, u]));
  const perm = getUserPermission(store, req.user.sub);

  if (perm.is_blocked || !perm.can_use_live_chat) {
    return fail(res, perm.blocked_reason || 'Live chat access is restricted for your account.', 403);
  }

  let patientId = req.user.role === 'patient' ? req.user.sub : req.body.patient_id;
  let doctorId = req.user.role === 'doctor' ? req.user.sub : req.body.doctor_id;

  if (!patientId) {
    return fail(res, 'Please select a patient to start a conversation.', 400);
  }

  if (!doctorId) {
    const firstDoctor = users.find((u) => u.role === 'doctor' && u.status !== 'inactive');
    doctorId = firstDoctor?.id || null;
  }

  if (!usersById.has(patientId)) {
    return fail(res, 'Selected patient account does not exist.', 404);
  }
  if (doctorId && !usersById.has(doctorId)) {
    return fail(res, 'Selected doctor account does not exist.', 404);
  }

  // Reuse existing conversation if one already exists between this patient & doctor
  let existing = store.conversations.find(
    (c) => c.patient_id === patientId && c.doctor_id === doctorId && c.status !== 'archived'
  );

  if (!existing) {
    const now = new Date().toISOString();
    existing = {
      id: createUuid(),
      patient_id: patientId,
      doctor_id: doctorId,
      assigned_by: req.user.role === 'admin' ? req.user.sub : null,
      status: 'active',
      chat_enabled: true,
      last_message_at: now,
      created_at: now,
      updated_at: now,
    };
    store.conversations.unshift(existing);
    writeChatStore(store);
    syncToSupabase('chat_conversations', 'insert', existing);

    // Join online sockets into the new room
    const io = getIo();
    if (io) {
      io.in(`user:${patientId}`).socketsJoin(`conv:${existing.id}`);
      if (doctorId) io.in(`user:${doctorId}`).socketsJoin(`conv:${existing.id}`);
      io.in('role:admin').socketsJoin(`conv:${existing.id}`);
    }

    emitToUser(patientId, 'conversation:refresh', { conversationId: existing.id });
    if (doctorId) emitToUser(doctorId, 'conversation:refresh', { conversationId: existing.id });
    emitToAdmins('conversation:refresh', { conversationId: existing.id });
  }

  const presenceMap = getOnlinePresenceSnapshot();
  return ok(res, enrichConversation(existing, store, usersById, presenceMap, req.user.sub), 'Conversation ready', 201);
}

// GET /api/live-chat/conversations/:id/messages
export async function getMessages(req, res) {
  const { id } = req.params;
  const store = readChatStore();
  const conv = store.conversations.find((c) => c.id === id);

  if (!conv) return fail(res, 'Conversation not found.', 404);
  if (!canAccessConversation(conv, req.user)) {
    return fail(res, 'Access denied to this conversation.', 403);
  }

  const users = readLocalUsers();
  const usersById = new Map(users.map((u) => [u.id, u]));
  const presenceMap = getOnlinePresenceSnapshot();

  const messages = store.messages
    .filter((m) => m.conversation_id === id)
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
    .map((m) => {
      const sender = usersById.get(m.sender_id);
      return {
        ...m,
        senderName: sender?.name || (m.sender_role === 'admin' ? 'Administrator' : 'User'),
      };
    });

  return ok(res, {
    conversation: enrichConversation(conv, store, usersById, presenceMap, req.user.sub),
    messages,
  });
}

// POST /api/live-chat/conversations/:id/read
export async function markConversationRead(req, res) {
  const { id } = req.params;
  const userId = req.user.sub;
  const store = readChatStore();
  const conv = store.conversations.find((c) => c.id === id);

  if (!conv) return fail(res, 'Conversation not found.', 404);
  if (!canAccessConversation(conv, req.user)) return fail(res, 'Access denied.', 403);

  const updatedIds = [];
  store.messages.forEach((m) => {
    if (m.conversation_id === id && m.sender_id !== userId) {
      if (!Array.isArray(m.read_by)) m.read_by = [];
      if (!m.read_by.includes(userId)) m.read_by.push(userId);
      if (m.delivery_status !== 'read') {
        m.delivery_status = 'read';
        updatedIds.push(m.id);
      }
    }
  });

  if (updatedIds.length > 0) {
    writeChatStore(store);
    emitToConversation(id, 'message:status', {
      conversationId: id,
      messageIds: updatedIds,
      status: 'read',
      readBy: userId,
    });
    emitToUser(conv.patient_id, 'conversation:refresh', { conversationId: id });
    if (conv.doctor_id) emitToUser(conv.doctor_id, 'conversation:refresh', { conversationId: id });
    emitToAdmins('conversation:refresh', { conversationId: id });
  }

  return ok(res, { updatedCount: updatedIds.length });
}

// POST /api/live-chat/conversations/:id/messages
export async function sendMessage(req, res) {
  const { id } = req.params;
  const userId = req.user.sub;
  const userRole = req.user.role || 'patient';

  const store = readChatStore();
  const conv = store.conversations.find((c) => c.id === id);
  if (!conv) return fail(res, 'Conversation not found.', 404);
  if (!canAccessConversation(conv, req.user)) return fail(res, 'Access denied to this conversation.', 403);

  const perm = getUserPermission(store, userId);
  if (perm.is_blocked || !perm.can_use_live_chat) {
    return fail(res, perm.blocked_reason || 'You have been blocked from sending live chat messages.', 403);
  }

  if (conv.chat_enabled === false && userRole !== 'admin') {
    return fail(res, 'This conversation has been paused or disabled by an administrator.', 403);
  }

  const bodyText = (req.body?.body || '').trim();
  const uploadedFiles = Array.isArray(req.files) ? req.files : [];

  if (!bodyText && uploadedFiles.length === 0) {
    return fail(res, 'Please enter a message or attach an image/document.', 400);
  }

  const messageId = createUuid();
  const now = new Date().toISOString();

  const attachments = uploadedFiles.map((f) => ({
    id: createUuid(),
    message_id: messageId,
    file_name: f.originalname,
    file_url: `/uploads/chat/${f.filename}`,
    mime_type: f.mimetype,
    file_size: f.size,
    created_at: now,
  }));

  // Determine delivery status based on recipient socket connection
  const peerId = userRole === 'patient' ? conv.doctor_id : conv.patient_id;
  const recipientOnline = peerId ? isUserSocketConnected(peerId) : false;

  const newMsg = {
    id: messageId,
    conversation_id: id,
    sender_id: userId,
    sender_role: userRole,
    senderName: req.user.name || 'User',
    body: bodyText,
    delivery_status: recipientOnline ? 'delivered' : 'sent',
    attachments,
    read_by: [userId],
    created_at: now,
  };

  store.messages.push(newMsg);
  conv.last_message_at = now;
  conv.updated_at = now;
  writeChatStore(store);

  syncToSupabase('chat_messages', 'insert', {
    id: newMsg.id,
    conversation_id: id,
    sender_id: userId,
    sender_role: userRole,
    body: bodyText,
    delivery_status: newMsg.delivery_status,
    created_at: now,
  });
  if (attachments.length > 0) {
    syncToSupabase('chat_attachments', 'insert', attachments);
  }

  // Ensure sockets are in the conversation room and broadcast immediately
  const io = getIo();
  if (io) {
    io.in(`user:${conv.patient_id}`).socketsJoin(`conv:${id}`);
    if (conv.doctor_id) io.in(`user:${conv.doctor_id}`).socketsJoin(`conv:${id}`);
    io.in('role:admin').socketsJoin(`conv:${id}`);
  }

  emitToConversation(id, 'message:new', newMsg);
  emitToUser(conv.patient_id, 'conversation:refresh', { conversationId: id });
  if (conv.doctor_id) emitToUser(conv.doctor_id, 'conversation:refresh', { conversationId: id });
  emitToAdmins('conversation:refresh', { conversationId: id });

  return ok(res, newMsg, 'Message sent', 201);
}

// PUT /api/live-chat/availability (Doctor / Admin)
export async function updateAvailability(req, res) {
  const status = req.body?.status === 'offline' ? 'offline' : 'online';
  const store = readChatStore();
  store.doctorAvailability[req.user.sub] = status;
  writeChatStore(store);
  broadcastPresence();

  return ok(res, { status }, `Availability set to ${status.toUpperCase()}`);
}

// PUT /api/live-chat/conversations/:id/assign (Admin only)
export async function assignConversation(req, res) {
  const { id } = req.params;
  const { doctor_id } = req.body;
  if (!doctor_id) return fail(res, 'Please select a doctor to assign.', 400);

  const users = readLocalUsers();
  const doctor = users.find((u) => u.id === doctor_id && u.role === 'doctor');
  if (!doctor) return fail(res, 'Target doctor account not found.', 404);

  const store = readChatStore();
  const conv = store.conversations.find((c) => c.id === id);
  if (!conv) return fail(res, 'Conversation not found.', 404);

  conv.doctor_id = doctor.id;
  conv.assigned_by = req.user.sub;
  conv.updated_at = new Date().toISOString();
  writeChatStore(store);

  syncToSupabase('chat_conversations', 'update', { doctor_id: doctor.id, assigned_by: req.user.sub }, { id });

  const io = getIo();
  if (io) {
    io.in(`user:${doctor.id}`).socketsJoin(`conv:${id}`);
  }

  emitToUser(conv.patient_id, 'conversation:refresh', { conversationId: id });
  emitToUser(doctor.id, 'conversation:refresh', { conversationId: id });
  emitToAdmins('conversation:refresh', { conversationId: id });

  const usersById = new Map(users.map((u) => [u.id, u]));
  const presenceMap = getOnlinePresenceSnapshot();

  return ok(
    res,
    enrichConversation(conv, store, usersById, presenceMap, req.user.sub),
    `Conversation assigned to ${doctor.name}`
  );
}

// PUT /api/live-chat/conversations/:id/toggle (Admin only: enable/pause/close conversation)
export async function toggleConversationStatus(req, res) {
  const { id } = req.params;
  const { chat_enabled, status } = req.body;

  const store = readChatStore();
  const conv = store.conversations.find((c) => c.id === id);
  if (!conv) return fail(res, 'Conversation not found.', 404);

  if (typeof chat_enabled === 'boolean') conv.chat_enabled = chat_enabled;
  if (status && ['active', 'closed', 'archived'].includes(status)) conv.status = status;
  conv.updated_at = new Date().toISOString();
  writeChatStore(store);

  emitToUser(conv.patient_id, 'conversation:refresh', { conversationId: id });
  if (conv.doctor_id) emitToUser(conv.doctor_id, 'conversation:refresh', { conversationId: id });
  emitToAdmins('conversation:refresh', { conversationId: id });

  return ok(res, conv, 'Conversation settings updated');
}

// GET /api/live-chat/permissions (Admin only: list all users + chat permissions)
export async function listPermissions(req, res) {
  const store = readChatStore();
  const users = readLocalUsers();
  const presenceMap = getOnlinePresenceSnapshot();

  const list = users.map((u) => safeUserProfile(u, presenceMap, store));
  return ok(res, list);
}

// PUT /api/live-chat/permissions/:userId (Admin only: block/unblock or toggle AI/Live chat permission)
export async function updatePermission(req, res) {
  const { userId } = req.params;
  const { can_use_live_chat, can_use_ai_chat, is_blocked, blocked_reason } = req.body;

  const users = readLocalUsers();
  const target = users.find((u) => u.id === userId);
  if (!target) return fail(res, 'User not found.', 404);
  if (target.role === 'admin' && is_blocked) {
    return fail(res, 'Administrators cannot block admin accounts.', 400);
  }

  const store = readChatStore();
  const current = getUserPermission(store, userId);

  const nextPerm = {
    user_id: userId,
    can_use_live_chat: typeof can_use_live_chat === 'boolean' ? can_use_live_chat : current.can_use_live_chat,
    can_use_ai_chat: typeof can_use_ai_chat === 'boolean' ? can_use_ai_chat : current.can_use_ai_chat,
    is_blocked: typeof is_blocked === 'boolean' ? is_blocked : current.is_blocked,
    blocked_reason:
      blocked_reason !== undefined
        ? blocked_reason
        : is_blocked === false
          ? ''
          : current.blocked_reason,
    updated_at: new Date().toISOString(),
  };

  store.permissions[userId] = nextPerm;
  writeChatStore(store);
  syncToSupabase('chat_permissions', 'upsert', nextPerm);

  emitToUser(userId, 'permission:updated', nextPerm);
  emitToAdmins('conversation:refresh', {});

  return ok(res, nextPerm, `Chat permissions updated for ${target.name}`);
}
