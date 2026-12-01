import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { supabase } from '../config/supabase.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../data');
const STORE_FILE = path.join(DATA_DIR, 'chat_store.json');

const SEED_DATA = {
  aiMessages: [],
  conversations: [
    {
      id: 'c1000000-0000-4000-8000-000000000001',
      patient_id: '11111111-1111-4111-8111-111111111111',
      doctor_id: '22222222-2222-4222-8222-222222222222',
      assigned_by: '33333333-3333-4333-8333-333333333333',
      status: 'active',
      chat_enabled: true,
      last_message_at: '2026-12-01T05:30:00.000Z',
      created_at: '2026-12-01T05:15:00.000Z',
      updated_at: '2026-12-01T05:30:00.000Z',
    },
  ],
  messages: [
    {
      id: 'm1000000-0000-4000-8000-000000000001',
      conversation_id: 'c1000000-0000-4000-8000-000000000001',
      sender_id: '11111111-1111-4111-8111-111111111111',
      sender_role: 'patient',
      body: 'Hello Dr. Mukesh, I have my routine Cardiology follow-up on Dec 5. Should I take my morning blood pressure tablet before fasting blood tests?',
      delivery_status: 'read',
      attachments: [],
      read_by: ['11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222'],
      created_at: '2026-12-01T05:20:00.000Z',
    },
    {
      id: 'm1000000-0000-4000-8000-000000000002',
      conversation_id: 'c1000000-0000-4000-8000-000000000001',
      sender_id: '22222222-2222-4222-8222-222222222222',
      sender_role: 'doctor',
      body: 'Good morning Rahul! Yes, you may take your regular blood pressure tablet with a small sip of plain water after your fasting blood draw, or bring it along to the clinic at 10:30 AM.',
      delivery_status: 'read',
      attachments: [],
      read_by: ['22222222-2222-4222-8222-222222222222', '11111111-1111-4111-8111-111111111111'],
      created_at: '2026-12-01T05:30:00.000Z',
    },
  ],
  permissions: {},
  doctorAvailability: {
    '22222222-2222-4222-8222-222222222222': 'online',
    '44444444-4444-4444-8444-444444444444': 'online',
  },
};

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_FILE)) {
    fs.writeFileSync(STORE_FILE, JSON.stringify(SEED_DATA, null, 2), 'utf-8');
  }
}

export function readChatStore() {
  try {
    ensureStore();
    const raw = fs.readFileSync(STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw || '{}');
    return {
      aiMessages: Array.isArray(parsed.aiMessages) ? parsed.aiMessages : [],
      conversations: Array.isArray(parsed.conversations) ? parsed.conversations : [],
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      permissions: parsed.permissions && typeof parsed.permissions === 'object' ? parsed.permissions : {},
      doctorAvailability:
        parsed.doctorAvailability && typeof parsed.doctorAvailability === 'object' ? parsed.doctorAvailability : {},
    };
  } catch (err) {
    console.error('Error reading chat_store.json:', err.message);
    return structuredClone(SEED_DATA);
  }
}

export function writeChatStore(store) {
  try {
    ensureStore();
    fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing chat_store.json:', err.message);
  }
}

export function getUserPermission(store, userId) {
  const existing = store.permissions[userId];
  return {
    user_id: userId,
    can_use_live_chat: existing?.can_use_live_chat !== false,
    can_use_ai_chat: existing?.can_use_ai_chat !== false,
    is_blocked: Boolean(existing?.is_blocked),
    blocked_reason: existing?.blocked_reason || '',
    updated_at: existing?.updated_at || null,
  };
}

// Best-effort non-blocking sync to Supabase tables if created
export async function syncToSupabase(table, action, payload, match = null) {
  try {
    if (action === 'insert') {
      await supabase.from(table).insert(payload);
    } else if (action === 'upsert') {
      await supabase.from(table).upsert(payload);
    } else if (action === 'update' && match) {
      await supabase.from(table).update(payload).match(match);
    } else if (action === 'delete' && match) {
      await supabase.from(table).delete().match(match);
    }
  } catch {
    // Non-blocking fallback to local store
  }
}

export function createUuid() {
  return crypto.randomUUID();
}
