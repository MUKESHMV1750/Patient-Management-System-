import { supabase } from '../config/supabase.js';
import { ok } from '../utils/http.js';

export async function summary(req, res) {
  try {
    const uid = req.user.sub;
    const isElevated = req.user.role === 'admin' || req.user.role === 'doctor';

    let patientsQ = supabase.from('patients').select('id,name,created_at', { count: 'exact' }).order('created_at', { ascending: false }).limit(5);
    let billsQ = supabase.from('bills').select('id,total_amount,payment_status', { count: 'exact' });

    if (!isElevated) {
      patientsQ = patientsQ.eq('user_id', uid);
      billsQ = billsQ.eq('user_id', uid);
    }

    const [p, b] = await Promise.all([patientsQ, billsQ]);
    const bills = b.data || [];

    return ok(res, {
      totalPatients: p.count || 0,
      recentPatients: p.data || [],
      totalBills: b.count || 0,
      totalPaid: bills.filter((x) => x.payment_status === 'Paid').reduce((s, x) => s + Number(x.total_amount), 0),
      totalPending: bills.filter((x) => x.payment_status === 'Pending').reduce((s, x) => s + Number(x.total_amount), 0),
    });
  } catch (err) {
    console.error('Dashboard summary error:', err);
    return ok(res, {
      totalPatients: 0,
      recentPatients: [],
      totalBills: 0,
      totalPaid: 0,
      totalPending: 0,
    });
  }
}
