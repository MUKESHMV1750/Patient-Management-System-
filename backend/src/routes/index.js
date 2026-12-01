import { Router } from 'express';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { asyncHandler } from '../utils/http.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import * as auth from '../controllers/auth.controller.js';
import * as patients from '../controllers/patients.controller.js';
import * as bills from '../controllers/bills.controller.js';
import * as payments from '../controllers/payments.controller.js';
import * as dashboard from '../controllers/dashboard.controller.js';
import * as messages from '../controllers/messages.controller.js';
import * as aiChat from '../controllers/aiChat.controller.js';
import * as liveChat from '../controllers/liveChat.controller.js';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const uploadChatFiles = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, liveChat.CHAT_UPLOAD_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').replace(/[^a-zA-Z0-9.]/g, '').slice(0, 12);
      cb(null, `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 4 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      const err = new Error('Unsupported file type. Allowed: JPG, PNG, WEBP, GIF, PDF, TXT, DOC, DOCX.');
      err.status = 400;
      cb(err);
    }
  },
});

// Conditional multer middleware so both JSON and multipart/form-data work seamlessly
function maybeUploadChat(req, res, next) {
  if (req.is('multipart/form-data')) {
    return uploadChatFiles.array('attachments', 4)(req, res, (err) => {
      if (err) {
        err.status = err.status || 400;
        return next(err);
      }
      return next();
    });
  }
  return next();
}

const r = Router();

// Public routes
r.post('/auth/register', asyncHandler(auth.register));
r.post('/auth/login', asyncHandler(auth.login));
r.post('/auth/forgot-password', asyncHandler(auth.forgotPassword));
r.post('/auth/reset-password', asyncHandler(auth.resetPassword));
r.post('/messages', asyncHandler(messages.create)); // Public contact inquiry

// Protected routes (requires JWT bearer token)
r.use(requireAuth);
r.get('/auth/me', asyncHandler(auth.me));
r.get('/dashboard/summary', asyncHandler(dashboard.summary));

// Admin User, Doctor, & Role Management
r.get('/admin/users', requireRole('admin'), asyncHandler(auth.getUsers));
r.post('/admin/users', requireRole('admin'), asyncHandler(auth.createUser));
r.put('/admin/users/:id', requireRole('admin'), asyncHandler(auth.updateUser));
r.put('/admin/users/:id/role', requireRole('admin'), asyncHandler(auth.updateUserRole));
r.put('/admin/users/:id/reset-password', requireRole('admin'), asyncHandler(auth.resetUserPassword));
r.put('/admin/users/:id/status', requireRole('admin'), asyncHandler(auth.toggleUserStatus));
r.delete('/admin/users/:id', requireRole('admin'), asyncHandler(auth.deleteUser));

// Patients
r.get('/patients', asyncHandler(patients.list));
r.post('/patients', asyncHandler(patients.create));
r.get('/patients/:id', asyncHandler(patients.getOne));
r.put('/patients/:id', asyncHandler(patients.update));
r.delete('/patients/:id', asyncHandler(patients.remove));

// Bills
r.get('/bills', asyncHandler(bills.list));
r.post('/bills', asyncHandler(bills.create));
r.get('/bills/:id', asyncHandler(bills.getOne));
r.put('/bills/:id', asyncHandler(bills.update));
r.delete('/bills/:id', asyncHandler(bills.remove));

// Payments
r.post('/payments/order', asyncHandler(payments.createOrder));
r.post('/payments/verify', asyncHandler(payments.verifyPayment));
r.post('/payments/upi-confirm', asyncHandler(payments.confirmUpiPayment));
r.get('/payments/bill/:billId', asyncHandler(payments.history));

// Messages (Staff inbox)
r.get('/messages', asyncHandler(messages.list));
r.patch('/messages/:id/read', asyncHandler(messages.markRead));
r.delete('/messages/:id', asyncHandler(messages.remove));

// AI Chat Assistant (Server-side secure endpoint)
r.get('/ai-chat/history', asyncHandler(aiChat.getHistory));
r.post('/ai-chat/message', asyncHandler(aiChat.sendMessage));
r.delete('/ai-chat/history', asyncHandler(aiChat.clearHistory));

// Live Chat Support (Socket.IO + REST)
r.get('/live-chat/bootstrap', asyncHandler(liveChat.getBootstrap));
r.get('/live-chat/conversations', asyncHandler(liveChat.listConversations));
r.post('/live-chat/conversations', asyncHandler(liveChat.createConversation));
r.get('/live-chat/conversations/:id/messages', asyncHandler(liveChat.getMessages));
r.post('/live-chat/conversations/:id/messages', maybeUploadChat, asyncHandler(liveChat.sendMessage));
r.post('/live-chat/conversations/:id/read', asyncHandler(liveChat.markConversationRead));
r.put('/live-chat/availability', requireRole('doctor', 'admin'), asyncHandler(liveChat.updateAvailability));

// Admin Live Chat Monitoring, Assignment & Permissions
r.put('/live-chat/conversations/:id/assign', requireRole('admin'), asyncHandler(liveChat.assignConversation));
r.put('/live-chat/conversations/:id/toggle', requireRole('admin'), asyncHandler(liveChat.toggleConversationStatus));
r.get('/live-chat/permissions', requireRole('admin'), asyncHandler(liveChat.listPermissions));
r.put('/live-chat/permissions/:userId', requireRole('admin'), asyncHandler(liveChat.updatePermission));

export default r;
