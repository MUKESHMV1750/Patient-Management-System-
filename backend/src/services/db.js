import { supabase } from '../config/supabase.js';
export async function query(table, method, payload, filters = []) {
  let q = supabase.from(table);
  if (method === 'select') q = q.select(payload || '*');
  if (method === 'insert') q = q.insert(payload).select('*');
  if (method === 'update') q = q.update(payload.data).eq('id', payload.id).select('*');
  if (method === 'delete') q = q.delete().eq('id', payload.id).select('*');
  for (const [field, op, value] of filters) q = q[op](field, value);
  const { data, error } = await q;
  if (error) { const e = new Error(error.message); e.status = error.code === '23505' ? 409 : 400; throw e; }
  return data;
}
