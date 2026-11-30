import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { supabase } from '../config/supabase.js';
import { ok, fail } from '../utils/http.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

// Ensure data folder and pre-seeded accounts exist with valid UUIDs
function initUsersFile() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const defaultPasswordHash = bcrypt.hashSync('password123', 10);
    const initialUsers = [
      {
        id: '11111111-1111-4111-8111-111111111111',
        name: 'Rahul Sharma',
        username: 'patient01',
        email: 'patient@medicare.in',
        role: 'patient',
        status: 'active',
        phone: '+91 98765 12345',
        blood_group: 'O+',
        password_hash: defaultPasswordHash,
        created_at: new Date().toISOString(),
      },
      {
        id: '22222222-2222-4222-8222-222222222222',
        name: 'Dr. Mukesh Kumar',
        username: 'doctor01',
        email: 'dr.mukesh@medicare.in',
        role: 'doctor',
        status: 'active',
        specialization: 'Senior Cardiologist & Internal Medicine',
        phone: '+91 98765 23456',
        consultation_fee: 650,
        password_hash: defaultPasswordHash,
        created_at: new Date().toISOString(),
      },
      {
        id: '33333333-3333-4333-8333-333333333333',
        name: 'Super Administrator',
        username: 'admin01',
        email: 'admin@medicare.in',
        role: 'admin',
        status: 'active',
        phone: '+91 98765 34567',
        department: 'Executive Clinic Administration',
        password_hash: defaultPasswordHash,
        created_at: new Date().toISOString(),
      },
      {
        id: '44444444-4444-4444-8444-444444444444',
        name: 'Dr. Priya Ananya',
        username: 'doctor02',
        email: 'dr.priya@medicare.in',
        role: 'doctor',
        status: 'active',
        specialization: 'Consultant Neurologist & Stroke Specialist',
        phone: '+91 98765 45678',
        consultation_fee: 700,
        password_hash: defaultPasswordHash,
        created_at: new Date().toISOString(),
      },
    ];

    if (!fs.existsSync(USERS_FILE)) {
      fs.writeFileSync(USERS_FILE, JSON.stringify(initialUsers, null, 2), 'utf-8');
    }
  } catch (err) {
    console.error('Error initializing users.json:', err.message);
  }
}

// Run once at startup
initUsersFile();

export function readLocalUsers() {
  try {
    if (!fs.existsSync(USERS_FILE)) {
      initUsersFile();
    }
    const raw = fs.readFileSync(USERS_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (e) {
    return [];
  }
}

export function writeLocalUsers(users) {
  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf-8');
  } catch (e) {
    console.error('Failed to write users.json:', e);
  }
}

// Strip password_hash before returning user data
function sanitizeUser(u) {
  if (!u) return null;
  const { password_hash, ...safe } = u;
  return safe;
}

/* ========================================================
   AUTHENTICATION: REGISTER
======================================================== */
export async function register(req, res) {
  const { name, email, username, password, role = 'patient', phone, blood_group, specialization } = req.body;

  if (!name?.trim() || !password || password.length < 6) {
    return fail(res, 'Please enter full name and password (minimum 6 characters)', 400);
  }

  // Derive or clean identifier
  const cleanEmail = (email || '').toLowerCase().trim();
  let cleanUsername = (username || '').toLowerCase().trim();

  // If no username provided, derive from email or name
  if (!cleanUsername) {
    if (cleanEmail && cleanEmail.includes('@')) {
      cleanUsername = cleanEmail.split('@')[0].replace(/[^a-z0-9_-]/g, '');
    } else {
      cleanUsername = name.toLowerCase().replace(/[^a-z0-9]/g, '') + Math.floor(100 + Math.random() * 900);
    }
  }

  const validRoles = ['patient', 'doctor', 'admin'];
  const userRole = validRoles.includes(role) ? role : 'patient';
  const localUsers = readLocalUsers();

  // Check email uniqueness if email provided
  if (cleanEmail && localUsers.some((u) => u.email && u.email.toLowerCase() === cleanEmail)) {
    return fail(res, 'This email address is already registered. Please sign in or use another email.', 409);
  }

  // Check username uniqueness
  if (localUsers.some((u) => u.username && u.username.toLowerCase() === cleanUsername)) {
    return fail(res, `Username "${cleanUsername}" is already taken. Please choose another username.`, 409);
  }

  const hash = await bcrypt.hash(password, 10);
  const newUser = {
    id: crypto.randomUUID(),
    name: name.trim(),
    username: cleanUsername,
    email: cleanEmail || `${cleanUsername}@medicare.in`,
    role: userRole,
    status: 'active',
    phone: phone || '',
    blood_group: blood_group || '',
    specialization: specialization || '',
    password_hash: hash,
    created_at: new Date().toISOString(),
  };

  localUsers.unshift(newUser);
  writeLocalUsers(localUsers);

  // Sync to Supabase in background if configured
  try {
    await supabase.from('users').insert({
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      password_hash: hash,
    });
  } catch (err) {
    // Non-blocking
  }

  const token = jwt.sign(
    { sub: newUser.id, email: newUser.email, username: newUser.username, name: newUser.name, role: newUser.role },
    process.env.JWT_SECRET || 'secret_jwt_fallback_key',
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );

  return ok(
    res,
    {
      token,
      user: sanitizeUser(newUser),
    },
    'Account registered successfully',
    201
  );
}

/* ========================================================
   AUTHENTICATION: LOGIN (Username OR Email)
======================================================== */
export async function login(req, res) {
  const { email, username, password, role } = req.body;
  const identifier = (username || email || '').toLowerCase().trim();

  if (!identifier || !password) {
    return fail(res, 'Username or email and password are required', 400);
  }

  const localUsers = readLocalUsers();
  let user = localUsers.find(
    (u) =>
      (u.username && u.username.toLowerCase() === identifier) ||
      (u.email && u.email.toLowerCase() === identifier)
  );

  // Fallback to Supabase if not found locally
  if (!user) {
    try {
      const { data: sbUser } = await supabase.from('users').select('*').eq('email', identifier).maybeSingle();
      if (sbUser) {
        user = {
          ...sbUser,
          username: sbUser.email.split('@')[0],
          role: role || 'patient',
          status: 'active',
        };
        localUsers.push(user);
        writeLocalUsers(localUsers);
      }
    } catch (err) {}
  }

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return fail(res, 'Invalid credentials. Please verify your username/email and password.', 401);
  }

  // Account status check
  if (user.status === 'inactive') {
    return fail(res, 'This account has been deactivated. Please contact your hospital administrator.', 403);
  }

  // Role portal match check
  if (role && user.role !== role) {
    return fail(
      res,
      `Access denied. This account has the role "${user.role.toUpperCase()}", but you attempted to login through the ${role.toUpperCase()} portal.`,
      403
    );
  }

  const effectiveRole = user.role || role || 'patient';
  const token = jwt.sign(
    { sub: user.id, email: user.email, username: user.username, name: user.name, role: effectiveRole },
    process.env.JWT_SECRET || 'secret_jwt_fallback_key',
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );

  return ok(
    res,
    {
      token,
      user: sanitizeUser(user),
    },
    'Login successful'
  );
}

/* ========================================================
   FORGOT & RESET PASSWORD (PUBLIC)
======================================================== */
export async function forgotPassword(req, res) {
  const { email, username } = req.body;
  const idf = (username || email || '').toLowerCase().trim();
  if (!idf) return fail(res, 'Username or email is required', 400);

  const localUsers = readLocalUsers();
  const user = localUsers.find(
    (u) =>
      (u.username && u.username.toLowerCase() === idf) ||
      (u.email && u.email.toLowerCase() === idf)
  );

  if (!user) {
    return fail(res, 'No registered user found with this credential', 404);
  }

  return ok(
    res,
    { email: user.email, username: user.username },
    `Password reset instructions sent to ${user.email}. (Demo password: "password123")`
  );
}

export async function resetPassword(req, res) {
  const { email, username, new_password } = req.body;
  const idf = (username || email || '').toLowerCase().trim();
  if (!idf || !new_password || new_password.length < 6) {
    return fail(res, 'Identifier and new password (min 6 chars) are required', 400);
  }

  const localUsers = readLocalUsers();
  const user = localUsers.find(
    (u) =>
      (u.username && u.username.toLowerCase() === idf) ||
      (u.email && u.email.toLowerCase() === idf)
  );

  if (!user) {
    return fail(res, 'User not found', 404);
  }

  user.password_hash = await bcrypt.hash(new_password, 10);
  writeLocalUsers(localUsers);

  return ok(res, null, 'Password has been reset successfully. Please sign in with your new password.');
}

/* ========================================================
   CURRENT AUTHENTICATED USER
======================================================== */
export async function me(req, res) {
  const localUsers = readLocalUsers();
  const user = localUsers.find((u) => u.id === req.user.sub || u.email === req.user.email);
  if (user) {
    return ok(res, { user: sanitizeUser(user) });
  }
  return ok(res, { user: req.user });
}

/* ========================================================
   ADMIN: USER & DOCTOR MANAGEMENT ENDPOINTS
======================================================== */

// GET /api/admin/users
export async function getUsers(req, res) {
  const { role, search } = req.query;
  const localUsers = readLocalUsers();
  let list = localUsers.map(sanitizeUser);

  if (role && role !== 'all') {
    list = list.filter((u) => u.role === role);
  }

  if (search?.trim()) {
    const q = search.trim().toLowerCase();
    list = list.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        (u.username && u.username.toLowerCase().includes(q)) ||
        (u.email && u.email.toLowerCase().includes(q)) ||
        (u.specialization && u.specialization.toLowerCase().includes(q))
    );
  }

  return ok(res, list);
}

// POST /api/admin/users
export async function createUser(req, res) {
  const { name, username, email, password, role = 'doctor', specialization, phone, status = 'active' } = req.body;

  if (!name?.trim() || !username?.trim() || !password || password.length < 6) {
    return fail(res, 'Name, unique username, and password (minimum 6 characters) are required', 400);
  }

  const cleanUsername = username.toLowerCase().trim();
  const cleanEmail = (email || `${cleanUsername}@medicare.in`).toLowerCase().trim();
  const localUsers = readLocalUsers();

  if (localUsers.some((u) => u.username && u.username.toLowerCase() === cleanUsername)) {
    return fail(res, `Username "${cleanUsername}" is already in use. Please enter a different username.`, 409);
  }

  if (cleanEmail && localUsers.some((u) => u.email && u.email.toLowerCase() === cleanEmail)) {
    return fail(res, `Email "${cleanEmail}" is already registered.`, 409);
  }

  const hash = await bcrypt.hash(password, 10);
  const newUser = {
    id: crypto.randomUUID(),
    name: name.trim(),
    username: cleanUsername,
    email: cleanEmail,
    role: ['admin', 'doctor', 'patient'].includes(role) ? role : 'doctor',
    status: status === 'inactive' ? 'inactive' : 'active',
    specialization: specialization || '',
    phone: phone || '',
    password_hash: hash,
    created_at: new Date().toISOString(),
  };

  localUsers.unshift(newUser);
  writeLocalUsers(localUsers);

  return ok(res, sanitizeUser(newUser), `${newUser.role.toUpperCase()} account created successfully`, 201);
}

// PUT /api/admin/users/:id
export async function updateUser(req, res) {
  const { id } = req.params;
  const { name, username, email, role, specialization, phone, status, password } = req.body;

  const localUsers = readLocalUsers();
  const idx = localUsers.findIndex((u) => u.id === id);
  if (idx === -1) {
    return fail(res, 'User account not found', 404);
  }

  const target = localUsers[idx];

  // If username changed, ensure uniqueness
  if (username && username.toLowerCase().trim() !== target.username?.toLowerCase()) {
    const cleanU = username.toLowerCase().trim();
    if (localUsers.some((u) => u.id !== id && u.username && u.username.toLowerCase() === cleanU)) {
      return fail(res, `Username "${cleanU}" is already taken by another user.`, 409);
    }
    target.username = cleanU;
  }

  // If email changed, ensure uniqueness
  if (email && email.toLowerCase().trim() !== target.email?.toLowerCase()) {
    const cleanE = email.toLowerCase().trim();
    if (localUsers.some((u) => u.id !== id && u.email && u.email.toLowerCase() === cleanE)) {
      return fail(res, `Email "${cleanE}" is already registered by another account.`, 409);
    }
    target.email = cleanE;
  }

  if (name?.trim()) target.name = name.trim();
  if (role && ['admin', 'doctor', 'patient'].includes(role)) target.role = role;
  if (status && ['active', 'inactive'].includes(status)) target.status = status;
  if (specialization !== undefined) target.specialization = specialization;
  if (phone !== undefined) target.phone = phone;

  // Password reset optionally inside update
  if (password && password.length >= 6) {
    target.password_hash = await bcrypt.hash(password, 10);
  }

  writeLocalUsers(localUsers);
  return ok(res, sanitizeUser(target), 'User details updated successfully');
}

// PUT /api/admin/users/:id/role
export async function updateUserRole(req, res) {
  const { id } = req.params;
  const { role } = req.body;

  if (!['admin', 'doctor', 'patient'].includes(role)) {
    return fail(res, 'Invalid role specified. Must be admin, doctor, or patient.', 400);
  }

  const localUsers = readLocalUsers();
  const user = localUsers.find((u) => u.id === id);
  if (!user) {
    return fail(res, 'User account not found', 404);
  }

  // Safeguard: Prevent changing role of the last active admin
  if (user.role === 'admin' && role !== 'admin') {
    const adminCount = localUsers.filter((u) => u.role === 'admin' && u.status === 'active').length;
    if (adminCount <= 1) {
      return fail(res, 'Cannot change role: System requires at least one active Administrator.', 400);
    }
  }

  const oldRole = user.role;
  user.role = role;
  writeLocalUsers(localUsers);

  return ok(res, sanitizeUser(user), `Role updated from ${oldRole.toUpperCase()} to ${role.toUpperCase()}`);
}

// PUT /api/admin/users/:id/reset-password
export async function resetUserPassword(req, res) {
  const { id } = req.params;
  const { new_password } = req.body;

  if (!new_password || new_password.length < 6) {
    return fail(res, 'New password must be at least 6 characters long', 400);
  }

  const localUsers = readLocalUsers();
  const user = localUsers.find((u) => u.id === id);
  if (!user) {
    return fail(res, 'User account not found', 404);
  }

  user.password_hash = await bcrypt.hash(new_password, 10);
  writeLocalUsers(localUsers);

  return ok(res, { id: user.id, username: user.username }, `Password reset successfully for ${user.name}`);
}

// PUT /api/admin/users/:id/status
export async function toggleUserStatus(req, res) {
  const { id } = req.params;
  const localUsers = readLocalUsers();
  const user = localUsers.find((u) => u.id === id);
  if (!user) {
    return fail(res, 'User account not found', 404);
  }

  // Safeguard: Cannot deactivate last admin
  if (user.role === 'admin' && user.status === 'active') {
    const adminCount = localUsers.filter((u) => u.role === 'admin' && u.status === 'active').length;
    if (adminCount <= 1) {
      return fail(res, 'Cannot deactivate the only active Administrator account.', 400);
    }
  }

  user.status = user.status === 'active' ? 'inactive' : 'active';
  writeLocalUsers(localUsers);

  return ok(res, sanitizeUser(user), `Account status updated to ${user.status.toUpperCase()}`);
}

// DELETE /api/admin/users/:id
export async function deleteUser(req, res) {
  const { id } = req.params;
  const localUsers = readLocalUsers();
  const idx = localUsers.findIndex((u) => u.id === id);
  if (idx === -1) {
    return fail(res, 'User account not found', 404);
  }

  const user = localUsers[idx];
  // Safeguard: Cannot delete last admin
  if (user.role === 'admin') {
    const adminCount = localUsers.filter((u) => u.role === 'admin').length;
    if (adminCount <= 1) {
      return fail(res, 'Cannot delete the primary Administrator account.', 400);
    }
  }

  localUsers.splice(idx, 1);
  writeLocalUsers(localUsers);

  return ok(res, { id }, `Account "${user.name}" (${user.username}) deleted successfully`);
}
