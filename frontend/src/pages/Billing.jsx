import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchBills, createBill, removeBill } from '../features/billing/billingSlice';
import { fetchPatients } from '../features/patients/patientSlice';
import api from '../services/api';
import {
  Plus,
  Trash2,
  CreditCard,
  ReceiptText,
  X,
  QrCode,
  Copy,
  Check,
  CheckCircle2,
  Smartphone,
  ShieldCheck,
  ExternalLink,
} from 'lucide-react';

const UPI_ID = 'mukeshmukesh1750@okhdfcbank';
const PAYEE_NAME = 'MediCare Healthcare (Mukesh)';

export default function Billing() {
  const dispatch = useDispatch();
  const { items, loading, error } = useSelector((s) => s.billing);
  const patients = useSelector((s) => s.patients.items);

  // Create Bill Form State
  const [form, setForm] = useState(false);
  const [patient_id, setPatient] = useState('');
  const [description, setDesc] = useState('');
  const [amount, setAmount] = useState('500.00');
  const [tax, setTax] = useState('0.00');
  const [payMode, setPayMode] = useState('upi'); // 'upi' or 'later'

  // General Status & Loading
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');

  // UPI QR Code Modal State
  const [qrModal, setQrModal] = useState(null); // holds bill object
  const [copied, setCopied] = useState(false);
  const [utrInput, setUtrInput] = useState('');
  const [confirmingUpi, setConfirmingUpi] = useState(false);

  useEffect(() => {
    dispatch(fetchBills());
    dispatch(fetchPatients());
  }, [dispatch]);

  const total = (Number(amount) || 0) + (Number(tax) || 0);

  const submit = async (e) => {
    e.preventDefault();
    const r = await dispatch(
      createBill({
        patient_id,
        description,
        amount: Number(amount),
        tax: Number(tax || 0),
      })
    );
    if (createBill.fulfilled.match(r)) {
      const created = r.payload;
      const patientObj = patients.find((p) => p.id === patient_id);
      setForm(false);
      setPatient('');
      setDesc('');
      setAmount('500.00');
      setTax('0.00');

      // If user selected instant UPI payment option, open QR modal immediately
      if (payMode === 'upi' && created) {
        setQrModal({
          ...created,
          patients: patientObj || { name: 'Patient' },
        });
      }
    }
  };

  const copyUpiId = () => {
    navigator.clipboard.writeText(UPI_ID);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const confirmUpi = async () => {
    if (!qrModal) return;
    setConfirmingUpi(true);
    setMessage('');
    try {
      await api.post('/payments/upi-confirm', {
        bill_id: qrModal.id,
        utr_number: utrInput,
        upi_id: UPI_ID,
      });
      setMessage(`UPI Payment of ₹${Number(qrModal.total_amount).toFixed(2)} verified successfully!`);
      dispatch(fetchBills());
      setQrModal((prev) => (prev ? { ...prev, payment_status: 'Paid' } : null));
    } catch (err) {
      setMessage(`Could not confirm UPI payment: ${err.message || 'Error occurred'}`);
    } finally {
      setConfirmingUpi(false);
    }
  };

  const payRazorpay = async (bill) => {
    setBusy(bill.id);
    setMessage('');
    try {
      const r = await api.post('/payments/order', { bill_id: bill.id });
      const order = r.data;
      if (!window.Razorpay) throw new Error('Razorpay Checkout script did not load');
      const checkout = new window.Razorpay({
        key: order.key_id,
        amount: order.amount,
        currency: order.currency,
        name: 'MediCare PMS',
        description: `Invoice ${bill.id.slice(0, 8).toUpperCase()}`,
        order_id: order.order_id,
        handler: async (response) => {
          try {
            await api.post('/payments/verify', response);
            setMessage('Payment verified successfully via Razorpay.');
            dispatch(fetchBills());
          } catch (e) {
            setMessage(e.message);
          }
        },
        modal: {
          ondismiss: () => setMessage('Checkout closed. Invoice payment remains pending until verified.'),
        },
      });
      checkout.on('payment.failed', (r) => setMessage(r.error?.description || 'Payment failed'));
      checkout.open();
    } catch (e) {
      setMessage(e.message);
    } finally {
      setBusy('');
    }
  };

  const del = (id) => {
    if (confirm('Delete this pending bill? This cannot be undone.')) {
      dispatch(removeBill(id));
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">REVENUE &amp; BILLING</span>
          <h1>Invoices &amp; Settlements</h1>
          <p>Generate patient invoices, collect payments via UPI QR Code or Razorpay.</p>
        </div>
        <button className="primary" onClick={() => setForm(true)}>
          <Plus size={16} /> Create Invoice
        </button>
      </div>

      {(error || message) && (
        <div className={`alert ${message.includes('verified') ? 'status paid' : ''}`} style={{ fontSize: '13px' }}>
          {error || message}
        </div>
      )}

      {/* Invoices List Panel */}
      <div className="panel">
        <div className="panel-head">
          <div>
            <h2>Clinical Invoices</h2>
            <p>Track consultation fees, UPI QR collections, and settlement records</p>
          </div>
        </div>

        {loading ? (
          <div className="empty">Loading invoices…</div>
        ) : items.length === 0 ? (
          <div className="empty">
            <ReceiptText size={32} style={{ color: 'var(--green)' }} />
            <b>No invoices created yet</b>
            <span>Click "Create Invoice" to bill your first patient consultation.</span>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Invoice ID</th>
                  <th>Patient Name</th>
                  <th>Description / Services</th>
                  <th>Total (INR)</th>
                  <th>Payment Status</th>
                  <th>Billing Date</th>
                  <th>Payment Options</th>
                </tr>
              </thead>
              <tbody>
                {items.map((b) => {
                  const isPaid = b.payment_status === 'Paid';
                  return (
                    <tr key={b.id}>
                      <td className="mono" style={{ color: 'var(--green)', fontWeight: 700 }}>
                        INV-{b.id.slice(0, 8).toUpperCase()}
                      </td>
                      <td>
                        <b>{b.patients?.name || 'Patient'}</b>
                      </td>
                      <td>
                        {b.description}
                        <small className="sub-id">
                          Base ₹{b.amount} + Tax ₹{b.tax}
                        </small>
                      </td>
                      <td>
                        <b style={{ color: 'var(--ink)' }}>₹{Number(b.total_amount).toFixed(2)}</b>
                      </td>
                      <td>
                        <span className={`status ${b.payment_status.toLowerCase()}`}>{b.payment_status}</span>
                      </td>
                      <td>{new Date(b.created_at).toLocaleDateString()}</td>
                      <td>
                        <div className="actions">
                          {!isPaid ? (
                            <>
                              {/* Primary UPI QR Code Payment Button */}
                              <button
                                className="qr-pay-btn"
                                onClick={() => {
                                  setUtrInput('');
                                  setQrModal(b);
                                }}
                                title="Pay using UPI QR Code"
                              >
                                <QrCode size={14} /> Pay via QR
                              </button>

                              {/* Secondary Razorpay Gateway */}
                              <button
                                className="pay-btn"
                                disabled={busy === b.id}
                                onClick={() => payRazorpay(b)}
                                title="Pay with Card or NetBanking via Razorpay"
                              >
                                <CreditCard size={14} />
                                {busy === b.id ? 'Loading…' : 'Card / PG'}
                              </button>

                              <button
                                className="icon-btn danger"
                                title="Delete Pending Bill"
                                onClick={() => del(b.id)}
                              >
                                <Trash2 size={16} />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                className="icon-btn"
                                onClick={() => setQrModal(b)}
                                title="View Payment Details"
                                style={{ color: 'var(--green)' }}
                              >
                                <CheckCircle2 size={15} style={{ marginRight: 4, display: 'inline', verticalAlign: 'middle' }} />
                                Receipt
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ========================================================
          1. CREATE INVOICE MODAL (With Payment Option)
      ======================================================== */}
      {form && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={submit}>
            <div className="modal-head">
              <div>
                <h2>Generate Patient Invoice</h2>
                <p>Select a patient and enter consultation / treatment costs.</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setForm(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="form-grid">
              <label className="span-2">
                Select Patient *
                <select required value={patient_id} onChange={(e) => setPatient(e.target.value)}>
                  <option value="">-- Choose Patient --</option>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (ID: {p.id.slice(0, 8).toUpperCase()})
                    </option>
                  ))}
                </select>
              </label>

              <label className="span-2">
                Service / Treatment Description *
                <input
                  required
                  value={description}
                  onChange={(e) => setDesc(e.target.value)}
                  placeholder="e.g., OPD Consultation & Diagnostics"
                />
              </label>

              <label>
                Base Amount (₹) *
                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="500.00"
                />
              </label>

              <label>
                Tax / GST (₹)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={tax}
                  onChange={(e) => setTax(e.target.value)}
                  placeholder="0.00"
                />
              </label>

              {/* Payment Option Selector */}
              <div className="span-2" style={{ marginTop: '4px' }}>
                <span style={{ fontSize: '11px', fontWeight: 800, color: '#4b6160', display: 'block' }}>
                  PAYMENT OPTION
                </span>
                <div className="pay-mode-selector">
                  <div
                    className={`pay-mode-card ${payMode === 'upi' ? 'active' : ''}`}
                    onClick={() => setPayMode('upi')}
                  >
                    <QrCode size={18} />
                    <div>
                      <div>Instant UPI QR Code</div>
                      <small style={{ fontWeight: 500, fontSize: '10px', color: 'var(--muted)' }}>
                        Scan &amp; pay to mukeshmukesh1750@okhdfcbank
                      </small>
                    </div>
                  </div>

                  <div
                    className={`pay-mode-card ${payMode === 'later' ? 'active' : ''}`}
                    onClick={() => setPayMode('later')}
                  >
                    <ReceiptText size={18} />
                    <div>
                      <div>Invoice Only</div>
                      <small style={{ fontWeight: 500, fontSize: '10px', color: 'var(--muted)' }}>
                        Save as pending and settle later
                      </small>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="total-line">
              <span>Total Calculated Invoice:</span>
              <b>₹{total.toFixed(2)}</b>
            </div>

            <div className="modal-actions">
              <button type="button" className="secondary" onClick={() => setForm(false)}>
                Cancel
              </button>
              <button className="primary" type="submit">
                {payMode === 'upi' ? 'Create & Open QR Code ↗' : 'Create Invoice'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================
          2. UPI QR CODE PAYMENT MODAL
      ======================================================== */}
      {qrModal && (
        <div className="modal-backdrop">
          <div className="modal" style={{ maxWidth: '520px' }}>
            <div className="modal-head">
              <div>
                <span
                  style={{
                    background: 'var(--mint)',
                    color: 'var(--green)',
                    fontSize: '10px',
                    fontWeight: '800',
                    padding: '3px 8px',
                    borderRadius: '20px',
                    display: 'inline-block',
                    marginBottom: '6px',
                  }}
                >
                  ⚡ UPI INSTANT PAYMENT
                </span>
                <h2>Scan &amp; Pay via UPI QR Code</h2>
                <p>Use Google Pay, PhonePe, Paytm, BHIM, or any UPI banking app</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setQrModal(null)}>
                <X size={18} />
              </button>
            </div>

            {/* Bill Info Card */}
            <div
              style={{
                background: '#f4faf8',
                border: '1px solid #d8ece6',
                borderRadius: '12px',
                padding: '14px 16px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px',
              }}
            >
              <div>
                <small style={{ fontSize: '11px', color: 'var(--muted)', fontWeight: 700, display: 'block' }}>
                  PATIENT &amp; INVOICE
                </small>
                <b style={{ color: 'var(--ink)', fontSize: '14px' }}>
                  {qrModal.patients?.name || 'Patient Record'}
                </b>
                <span style={{ fontSize: '11px', color: 'var(--muted)', display: 'block' }}>
                  INV-{qrModal.id.slice(0, 8).toUpperCase()} · {qrModal.description}
                </span>
              </div>
              <div style={{ textAlign: 'right' }}>
                <small style={{ fontSize: '11px', color: 'var(--muted)', fontWeight: 700, display: 'block' }}>
                  AMOUNT PAYABLE
                </small>
                <b style={{ fontSize: '22px', color: 'var(--green)', fontStyle: 'normal' }}>
                  ₹{Number(qrModal.total_amount).toFixed(2)}
                </b>
              </div>
            </div>

            {/* Dynamic QR Code Box */}
            {(() => {
              const amountStr = Number(qrModal.total_amount).toFixed(2);
              const invoiceTag = `INV-${qrModal.id.slice(0, 8).toUpperCase()}`;
              const upiUrl = `upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent(
                PAYEE_NAME
              )}&am=${amountStr}&cu=INR&tn=${encodeURIComponent(invoiceTag)}`;
              const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&margin=8&data=${encodeURIComponent(
                upiUrl
              )}`;

              const isPaid = qrModal.payment_status === 'Paid';

              return (
                <>
                  <div className="qr-card-wrap">
                    <div className="qr-image-frame">
                      <img
                        src={qrImageUrl}
                        alt="UPI Payment QR Code"
                        loading="eager"
                      />
                    </div>

                    <div style={{ textAlign: 'center', marginTop: '10px' }}>
                      <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--muted)' }}>
                        SCAN WITH ANY UPI APP
                      </span>
                    </div>

                    {/* Official UPI ID Box with 1-Click Copy */}
                    <div className="upi-id-badge">
                      <div>
                        <small>OFFICIAL UPI ID</small>
                        <b>{UPI_ID}</b>
                      </div>
                      <button
                        type="button"
                        className="secondary"
                        style={{ padding: '6px 10px', fontSize: '11px' }}
                        onClick={copyUpiId}
                      >
                        {copied ? <Check size={14} style={{ color: 'var(--green)' }} /> : <Copy size={14} />}
                        {copied ? 'Copied!' : 'Copy ID'}
                      </button>
                    </div>

                    {/* Supported Apps Badges */}
                    <div className="upi-apps-row">
                      <span className="upi-app-pill">Google Pay</span>
                      <span className="upi-app-pill">PhonePe</span>
                      <span className="upi-app-pill">Paytm</span>
                      <span className="upi-app-pill">BHIM</span>
                      <span className="upi-app-pill">HDFC</span>
                      <span className="upi-app-pill">Cred</span>
                      <span className="upi-app-pill">Any UPI</span>
                    </div>

                    {/* Direct Launch on Mobile */}
                    <a
                      href={upiUrl}
                      className="secondary"
                      style={{
                        marginTop: '12px',
                        width: '100%',
                        fontSize: '11px',
                        justifyContent: 'center',
                        textDecoration: 'none',
                        border: '1px solid var(--line)',
                      }}
                    >
                      <Smartphone size={14} /> Pay via Installed Mobile UPI App
                    </a>
                  </div>

                  {/* Settlement / Confirmation Section */}
                  {isPaid ? (
                    <div
                      style={{
                        background: '#dcfce7',
                        border: '1px solid #86efac',
                        borderRadius: '12px',
                        padding: '16px',
                        textAlign: 'center',
                        color: '#15803d',
                      }}
                    >
                      <CheckCircle2 size={32} style={{ margin: '0 auto 6px' }} />
                      <b style={{ display: 'block', fontSize: '15px' }}>Payment Verified &amp; Settled!</b>
                      <p style={{ fontSize: '12px', margin: '4px 0 0' }}>
                        This invoice has been marked as Paid via UPI ({UPI_ID}).
                      </p>
                    </div>
                  ) : (
                    <div style={{ marginTop: '14px' }}>
                      <label style={{ fontSize: '11px', fontWeight: 800, color: 'var(--muted)', display: 'block', marginBottom: '6px' }}>
                        CONFIRM SETTLEMENT (FOR RECEPTION / PATIENT)
                      </label>
                      <input
                        style={{
                          width: '100%',
                          border: '1px solid var(--line)',
                          borderRadius: '8px',
                          padding: '10px 12px',
                          fontSize: '12px',
                          marginBottom: '10px',
                        }}
                        placeholder="Enter UPI Transaction / UTR No. (optional)"
                        value={utrInput}
                        onChange={(e) => setUtrInput(e.target.value)}
                      />

                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          type="button"
                          className="primary"
                          style={{ flex: 1, padding: '12px', justifyContent: 'center' }}
                          disabled={confirmingUpi}
                          onClick={confirmUpi}
                        >
                          <ShieldCheck size={16} />
                          {confirmingUpi ? 'Verifying…' : 'Confirm UPI Payment (Mark as Paid)'}
                        </button>
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => setQrModal(null)}
                        >
                          Close
                        </button>
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}
    </>
  );
}
