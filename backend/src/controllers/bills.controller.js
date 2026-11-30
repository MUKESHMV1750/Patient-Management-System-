import { supabase } from '../config/supabase.js';
import { ok, fail } from '../utils/http.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../data');
const BILLS_BACKUP_FILE = path.join(DATA_DIR, 'bills_backup.json');

// Ensure user exists in Supabase
async function ensureUserExistsInSupabase(userId, userObj = {}) {
  try {
    const { data: existing } = await supabase.from('users').select('id').eq('id', userId).maybeSingle();
    if (!existing) {
      await supabase.from('users').upsert(
        {
          id: userId,
          name: userObj.name || 'Hospital Staff',
          email: userObj.email || `${userId}@medicare.in`,
          password_hash: 'placeholder_hash',
        },
        { onConflict: 'id' }
      );
    }
  } catch (err) {
    console.warn('Supabase ensureUserExists warning in bills:', err.message);
  }
}

function getLocalBackupBills() {
  try {
    if (fs.existsSync(BILLS_BACKUP_FILE)) {
      return JSON.parse(fs.readFileSync(BILLS_BACKUP_FILE, 'utf-8'));
    }
  } catch (e) {}
  return [];
}

function saveLocalBackupBill(bill) {
  try {
    const list = getLocalBackupBills();
    const idx = list.findIndex((b) => b.id === bill.id);
    if (idx >= 0) list[idx] = bill;
    else list.unshift(bill);
    fs.writeFileSync(BILLS_BACKUP_FILE, JSON.stringify(list, null, 2), 'utf-8');
  } catch (e) {}
}

export async function list(req, res) {
  try {
    let q = supabase.from('bills').select('*, patients(name)').order('created_at', { ascending: false });
    if (req.user && req.user.role !== 'admin' && req.user.role !== 'doctor') {
      q = q.eq('user_id', req.user.sub);
    }

    const { data, error } = await q;
    if (error) {
      console.warn('Supabase bills list error, using local backup:', error.message);
      return ok(res, getLocalBackupBills());
    }
    return ok(res, data || []);
  } catch (err) {
    return ok(res, getLocalBackupBills());
  }
}

export async function getOne(req, res) {
  try {
    let q = supabase.from('bills').select('*, patients(name)').eq('id', req.params.id);
    if (req.user && req.user.role !== 'admin' && req.user.role !== 'doctor') {
      q = q.eq('user_id', req.user.sub);
    }
    const { data, error } = await q.maybeSingle();
    if (error || !data) {
      const backup = getLocalBackupBills().find((b) => b.id === req.params.id);
      if (backup) return ok(res, backup);
      return res.status(404).json({ success: false, message: 'Bill not found' });
    }
    return ok(res, data);
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Error retrieving bill' });
  }
}

export async function create(req, res) {
  const { patient_id, description, amount, tax = 0 } = req.body;
  const a = Number(amount);
  const t = Number(tax);

  if (!patient_id || !description?.trim() || !Number.isFinite(a) || a <= 0 || !Number.isFinite(t) || t < 0) {
    return res.status(400).json({
      success: false,
      message: 'Patient, description, positive amount and non-negative tax are required',
    });
  }

  try {
    await ensureUserExistsInSupabase(req.user.sub, req.user);

    const payload = {
      user_id: req.user.sub,
      patient_id,
      description: description.trim(),
      amount: a,
      tax: t,
      total_amount: Number((a + t).toFixed(2)),
      payment_status: 'Pending',
    };

    const { data, error } = await supabase.from('bills').insert(payload).select('*').single();
    if (error) {
      console.warn('Supabase bill insert error, using backup:', error.message);
      const fallbackBill = {
        id: crypto.randomUUID(),
        ...payload,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      saveLocalBackupBill(fallbackBill);
      return ok(res, fallbackBill, 'Bill created', 201);
    }

    saveLocalBackupBill(data);
    return ok(res, data, 'Bill created', 201);
  } catch (err) {
    console.error('Error in create bill:', err);
    return res.status(500).json({ success: false, message: 'Could not create bill' });
  }
}

export async function update(req, res) {
  const { description, amount, tax } = req.body;
  const a = Number(amount);
  const t = Number(tax);

  if (!description?.trim() || !Number.isFinite(a) || a <= 0 || !Number.isFinite(t) || t < 0) {
    return res.status(400).json({
      success: false,
      message: 'Enter a description, positive amount and valid tax',
    });
  }

  try {
    let q = supabase
      .from('bills')
      .update({
        description: description.trim(),
        amount: a,
        tax: t,
        total_amount: Number((a + t).toFixed(2)),
        updated_at: new Date().toISOString(),
      })
      .eq('id', req.params.id)
      .eq('payment_status', 'Pending');

    if (req.user && req.user.role !== 'admin' && req.user.role !== 'doctor') {
      q = q.eq('user_id', req.user.sub);
    }

    const { data, error } = await q.select('*').maybeSingle();
    if (error || !data) {
      return res.status(404).json({ success: false, message: 'Pending bill not found' });
    }
    saveLocalBackupBill(data);
    return ok(res, data, 'Bill updated');
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Could not update bill' });
  }
}

export async function remove(req, res) {
  try {
    let q = supabase.from('bills').delete().eq('id', req.params.id).eq('payment_status', 'Pending');
    if (req.user && req.user.role !== 'admin' && req.user.role !== 'doctor') {
      q = q.eq('user_id', req.user.sub);
    }

    const { data, error } = await q.select('id').maybeSingle();
    if (error || !data) {
      return res.status(404).json({ success: false, message: 'Pending bill not found; paid bills cannot be deleted' });
    }
    return ok(res, { id: data.id }, 'Bill deleted');
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Could not delete bill' });
  }
}
