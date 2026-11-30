import { Router } from 'express';
import { asyncHandler } from '../utils/http.js';
import { requireAuth } from '../middleware/auth.js';
import * as auth from '../controllers/auth.controller.js';
import * as patients from '../controllers/patients.controller.js';
import * as bills from '../controllers/bills.controller.js';
import * as payments from '../controllers/payments.controller.js';
import * as dashboard from '../controllers/dashboard.controller.js';
import * as messages from '../controllers/messages.controller.js';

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
r.get('/admin/users', asyncHandler(auth.getUsers));
r.post('/admin/users', asyncHandler(auth.createUser));
r.put('/admin/users/:id', asyncHandler(auth.updateUser));
r.put('/admin/users/:id/role', asyncHandler(auth.updateUserRole));
r.put('/admin/users/:id/reset-password', asyncHandler(auth.resetUserPassword));
r.put('/admin/users/:id/status', asyncHandler(auth.toggleUserStatus));
r.delete('/admin/users/:id', asyncHandler(auth.deleteUser));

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

export default r;
