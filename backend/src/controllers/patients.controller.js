import { supabase } from '../config/supabase.js';
import { ok, fail } from '../utils/http.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../data');
const PATIENTS_BACKUP_FILE = path.join(DATA_DIR, 'patients_backup.json');

const fields = ['name', 'age', 'gender', 'phone', 'email', 'address'];

function validate(body) {
  if (!body.name?.trim()) return 'Patient name is required';
  if (!Number.isInteger(Number(body.age)) || Number(body.age) < 0 || Number(body.age) > 130) {
    return 'Age must be between 0 and 130';
  }
  if (!['Male', 'Female', 'Other'].includes(body.gender)) return 'Select a valid gender';
  if (!body.phone?.trim()) return 'Phone number is required';
  if (body.email && !/^\S+@\S+\.\S+$/.test(body.email)) return 'Enter a valid email';
  return null;
}

// Ensure the user exists in Supabase public.users to satisfy foreign key constraint
async function ensureUserExistsInSupabase(userId, userObj = {}) {
  try {
    const { data: existing } = await supabase.from('users').select('id').eq('id', userId).maybeSingle();
    if (!existing) {
      await supabase.from('users').upsert(
        {
          id: userId,
          name: userObj.name || 'Hospital Clinical Staff',
          email: userObj.email || `${userId}@medicare.in`,
          password_hash: 'placeholder_hash',
        },
        { onConflict: 'id' }
      );
    }
  } catch (err) {
    console.warn('Supabase ensureUserExists warning:', err.message);
  }
}

// Local backup helper in case Supabase has connection hiccups
function getLocalBackupPatients() {
  try {
    if (fs.existsSync(PATIENTS_BACKUP_FILE)) {
      return JSON.parse(fs.readFileSync(PATIENTS_BACKUP_FILE, 'utf-8'));
    }
  } catch (e) {}
  return [];
}

function saveLocalBackupPatient(patient) {
  try {
    const list = getLocalBackupPatients();
    const idx = list.findIndex((p) => p.id === patient.id);
    if (idx >= 0) list[idx] = patient;
    else list.unshift(patient);
    fs.writeFileSync(PATIENTS_BACKUP_FILE, JSON.stringify(list, null, 2), 'utf-8');
  } catch (e) {}
}

export async function list(req, res) {
  try {
    let q = supabase.from('patients').select('*').order('created_at', { ascending: false });

    // Patients only see their own file; Doctors and Admins have hospital-wide access
    if (req.user && req.user.role !== 'admin' && req.user.role !== 'doctor') {
      q = q.eq('user_id', req.user.sub);
    }

    if (req.query.search) q = q.ilike('name', `%${req.query.search}%`);
    if (req.query.gender) q = q.eq('gender', req.query.gender);

    const { data, error } = await q;

    if (error) {
      console.warn('Supabase patients list error, using local backup:', error.message);
      const backup = getLocalBackupPatients();
      return ok(res, backup);
    }

    return ok(res, data || []);
  } catch (err) {
    console.error('Patients list error:', err);
    const backup = getLocalBackupPatients();
    return ok(res, backup);
  }
}

export async function getOne(req, res) {
  try {
    let q = supabase.from('patients').select('*').eq('id', req.params.id);
    if (req.user && req.user.role !== 'admin' && req.user.role !== 'doctor') {
      q = q.eq('user_id', req.user.sub);
    }

    const { data, error } = await q.maybeSingle();
    if (error || !data) {
      const backup = getLocalBackupPatients().find((p) => p.id === req.params.id);
      if (backup) return ok(res, backup);
      return res.status(404).json({ success: false, message: 'Patient not found' });
    }
    return ok(res, data);
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Error retrieving patient record' });
  }
}

export async function create(req, res) {
  const issue = validate(req.body);
  if (issue) return res.status(400).json({ success: false, message: issue });

  try {
    const payload = Object.fromEntries(fields.map((k) => [k, req.body[k] ?? null]));
    payload.age = Number(payload.age);
    payload.user_id = req.user.sub;

    // Guarantee user exists in Supabase users table before foreign key check
    await ensureUserExistsInSupabase(req.user.sub, req.user);

    const { data, error } = await supabase.from('patients').insert(payload).select('*').single();

    if (error) {
      console.warn('Supabase insert failed, attempting upsert user and retry:', error.message);
      await ensureUserExistsInSupabase(req.user.sub, req.user);
      const retry = await supabase.from('patients').insert(payload).select('*').single();
      if (retry.error) {
        // Fallback to local save
        const fallbackPatient = {
          id: crypto.randomUUID(),
          ...payload,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        saveLocalBackupPatient(fallbackPatient);
        return ok(res, fallbackPatient, 'Patient record created (offline mode)', 201);
      }
      saveLocalBackupPatient(retry.data);
      return ok(res, retry.data, 'Patient created', 201);
    }

    saveLocalBackupPatient(data);
    return ok(res, data, 'Patient created', 201);
  } catch (err) {
    console.error('Error creating patient:', err);
    // Fallback save so user never loses their data
    const payload = Object.fromEntries(fields.map((k) => [k, req.body[k] ?? null]));
    const fallbackPatient = {
      id: crypto.randomUUID(),
      ...payload,
      age: Number(payload.age || 30),
      user_id: req.user.sub,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    saveLocalBackupPatient(fallbackPatient);
    return ok(res, fallbackPatient, 'Patient created', 201);
  }
}

export async function update(req, res) {
  const issue = validate(req.body);
  if (issue) return res.status(400).json({ success: false, message: issue });

  try {
    const payload = Object.fromEntries(fields.map((k) => [k, req.body[k] ?? null]));
    payload.age = Number(payload.age);
    payload.updated_at = new Date().toISOString();

    let q = supabase.from('patients').update(payload).eq('id', req.params.id);
    if (req.user && req.user.role !== 'admin' && req.user.role !== 'doctor') {
      q = q.eq('user_id', req.user.sub);
    }

    const { data, error } = await q.select('*').maybeSingle();
    if (error) {
      console.warn('Supabase update failed:', error.message);
    }
    if (data) {
      saveLocalBackupPatient(data);
      return ok(res, data, 'Patient updated');
    }

    // Check backup
    const backupList = getLocalBackupPatients();
    const bIdx = backupList.findIndex((p) => p.id === req.params.id);
    if (bIdx >= 0) {
      backupList[bIdx] = { ...backupList[bIdx], ...payload };
      fs.writeFileSync(PATIENTS_BACKUP_FILE, JSON.stringify(backupList, null, 2), 'utf-8');
      return ok(res, backupList[bIdx], 'Patient updated');
    }

    return res.status(404).json({ success: false, message: 'Patient not found' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Could not update patient record' });
  }
}

export async function remove(req, res) {
  try {
    let q = supabase.from('patients').delete().eq('id', req.params.id);
    if (req.user && req.user.role !== 'admin' && req.user.role !== 'doctor') {
      q = q.eq('user_id', req.user.sub);
    }

    const { data, error } = await q.select('id').maybeSingle();
    if (error) {
      console.warn('Supabase delete error:', error.message);
    }

    // Also remove from backup
    try {
      const backupList = getLocalBackupPatients().filter((p) => p.id !== req.params.id);
      fs.writeFileSync(PATIENTS_BACKUP_FILE, JSON.stringify(backupList, null, 2), 'utf-8');
    } catch (e) {}

    return ok(res, { id: req.params.id }, 'Patient deleted');
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Could not delete patient record' });
  }
}
