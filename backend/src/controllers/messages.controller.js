import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { supabase } from '../config/supabase.js';
import { ok, fail } from '../utils/http.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '..', '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'messages.json');

// Ensure data folder and file exist
function getLocalMessages() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify([]), 'utf-8');
      return [];
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    return JSON.parse(raw || '[]');
  } catch (err) {
    console.error('Error reading local messages:', err);
    return [];
  }
}

function saveLocalMessages(messages) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(messages, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing local messages:', err);
  }
}

// 1. Submit a new contact message (Public)
export async function create(req, res) {
  const { name, email, phone, subject, message } = req.body;

  if (!name?.trim() || !email?.trim() || !message?.trim()) {
    return fail(res, 'Name, email, and message are required.');
  }

  const newMsg = {
    id: crypto.randomUUID(),
    name: name.trim(),
    email: email.trim().toLowerCase(),
    phone: phone ? phone.trim() : '',
    subject: subject ? subject.trim() : 'General Inquiry',
    message: message.trim(),
    status: 'unread',
    created_at: new Date().toISOString(),
  };

  // Try saving to Supabase if table exists
  try {
    await supabase.from('messages').insert(newMsg);
  } catch (sbErr) {
    // If Supabase table does not exist, silent fallback to local storage
  }

  // Always save locally to ensure guaranteed persistence
  const local = getLocalMessages();
  local.unshift(newMsg);
  saveLocalMessages(local);

  return ok(res, { message: newMsg }, 'Your message has been sent successfully.', 201);
}

// 2. List all messages (Protected)
export async function list(req, res) {
  let items = [];

  // Try Supabase first
  try {
    const { data, error } = await supabase.from('messages').select('*').order('created_at', { ascending: false });
    if (!error && data && data.length > 0) {
      items = data;
    }
  } catch (sbErr) {
    // Supabase table not present, use local
  }

  // Fallback to local
  if (items.length === 0) {
    items = getLocalMessages();
  }

  const unreadCount = items.filter((m) => m.status === 'unread').length;
  return ok(res, { items, unreadCount });
}

// 3. Mark message as read (Protected)
export async function markRead(req, res) {
  const { id } = req.params;

  try {
    await supabase.from('messages').update({ status: 'read' }).eq('id', id);
  } catch (e) {}

  const local = getLocalMessages();
  const target = local.find((m) => m.id === id);
  if (target) {
    target.status = 'read';
    saveLocalMessages(local);
  }

  return ok(res, { success: true }, 'Message marked as read');
}

// 4. Delete message (Protected)
export async function remove(req, res) {
  const { id } = req.params;

  try {
    await supabase.from('messages').delete().eq('id', id);
  } catch (e) {}

  let local = getLocalMessages();
  local = local.filter((m) => m.id !== id);
  saveLocalMessages(local);

  return ok(res, { success: true }, 'Message deleted');
}
