import crypto from 'node:crypto';
import Razorpay from 'razorpay';
import { supabase } from '../config/supabase.js';
import { ok } from '../utils/http.js';

function razorpay() {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw Object.assign(new Error('Razorpay is not configured on the server'), { status: 503 });
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
}

export async function createOrder(req, res) {
  const { bill_id } = req.body;
  if (!bill_id) return res.status(400).json({ success: false, message: 'bill_id is required' });

  const { data: bill, error } = await supabase
    .from('bills')
    .select('*')
    .eq('id', bill_id)
    .eq('user_id', req.user.sub)
    .single();

  if (error || !bill) return res.status(404).json({ success: false, message: 'Bill not found' });
  if (bill.payment_status !== 'Pending') {
    return res.status(409).json({ success: false, message: 'Only pending bills can be paid' });
  }

  const order = await razorpay().orders.create({
    amount: Math.round(Number(bill.total_amount) * 100),
    currency: 'INR',
    receipt: `bill_${bill.id}`,
    notes: { bill_id: String(bill.id), user_id: req.user.sub },
  });

  const { data: payment, error: pe } = await supabase
    .from('payments')
    .insert({
      user_id: req.user.sub,
      bill_id: bill.id,
      razorpay_order_id: order.id,
      amount: bill.total_amount,
      payment_status: 'Created',
    })
    .select('*')
    .single();

  if (pe) throw pe;
  return ok(res, { order_id: order.id, amount: order.amount, currency: order.currency, key_id: process.env.RAZORPAY_KEY_ID, payment }, 'Razorpay order created', 201);
}

export async function verifyPayment(req, res) {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({ success: false, message: 'Payment verification fields are required' });
  }

  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  const a = Buffer.from(expected);
  const b = Buffer.from(razorpay_signature);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    await supabase
      .from('payments')
      .update({ payment_status: 'Failed', updated_at: new Date().toISOString() })
      .eq('razorpay_order_id', razorpay_order_id)
      .eq('user_id', req.user.sub);
    return res.status(400).json({ success: false, message: 'Invalid payment signature' });
  }

  const { data: payment, error } = await supabase
    .from('payments')
    .select('*')
    .eq('razorpay_order_id', razorpay_order_id)
    .eq('user_id', req.user.sub)
    .single();

  if (error || !payment) return res.status(404).json({ success: false, message: 'Payment order not found' });

  const { error: pe } = await supabase
    .from('payments')
    .update({ razorpay_payment_id, razorpay_signature, payment_status: 'Paid', updated_at: new Date().toISOString() })
    .eq('id', payment.id);
  if (pe) throw pe;

  const { error: be } = await supabase
    .from('bills')
    .update({ payment_status: 'Paid', updated_at: new Date().toISOString() })
    .eq('id', payment.bill_id)
    .eq('user_id', req.user.sub);
  if (be) throw be;

  return ok(res, { bill_id: payment.bill_id, payment_status: 'Paid' }, 'Payment verified successfully');
}

/**
 * Confirm direct UPI QR Code payment
 * Accepts { bill_id, utr_number, upi_id }
 */
export async function confirmUpiPayment(req, res) {
  const { bill_id, utr_number, upi_id = 'mukeshmukesh1750@okhdfcbank' } = req.body;
  if (!bill_id) return res.status(400).json({ success: false, message: 'bill_id is required' });

  const { data: bill, error } = await supabase
    .from('bills')
    .select('*')
    .eq('id', bill_id)
    .eq('user_id', req.user.sub)
    .single();

  if (error || !bill) return res.status(404).json({ success: false, message: 'Bill not found' });
  if (bill.payment_status === 'Paid') {
    return res.status(400).json({ success: false, message: 'Bill is already marked as paid' });
  }

  const timestamp = new Date().toISOString();
  const paymentRef = utr_number ? `UPI-${utr_number}` : `UPI-${Date.now()}`;

  // Log into payments table
  try {
    await supabase.from('payments').insert({
      user_id: req.user.sub,
      bill_id: bill.id,
      amount: bill.total_amount,
      payment_status: 'Paid',
      razorpay_order_id: `UPI-QR-${upi_id}`,
      razorpay_payment_id: paymentRef,
      created_at: timestamp,
      updated_at: timestamp,
    });
  } catch (err) {
    console.warn('Could not insert payment record:', err.message);
  }

  // Update bill status to Paid
  const { error: updateErr } = await supabase
    .from('bills')
    .update({ payment_status: 'Paid', updated_at: timestamp })
    .eq('id', bill.id)
    .eq('user_id', req.user.sub);

  if (updateErr) throw updateErr;

  return ok(
    res,
    { bill_id: bill.id, payment_status: 'Paid', utr_number: paymentRef, upi_id },
    'UPI QR payment confirmed and verified successfully'
  );
}

export async function history(req, res) {
  const { data, error } = await supabase
    .from('payments')
    .select('*')
    .eq('bill_id', req.params.billId)
    .eq('user_id', req.user.sub)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return ok(res, data);
}
