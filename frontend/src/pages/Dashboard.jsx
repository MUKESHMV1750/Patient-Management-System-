import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, ReceiptText, IndianRupee, Clock3, ArrowUpRight, Plus, UserCheck, Mail, MessageSquare } from 'lucide-react';
import api from '../services/api';

export default function Dashboard() {
  const [d, setD] = useState(null);
  const [messages, setMessages] = useState([]);
  const [err, setErr] = useState('');

  useEffect(() => {
    api
      .get('/dashboard/summary')
      .then((r) => setD(r.data))
      .catch((e) => setErr(e.message));

    api
      .get('/messages')
      .then((r) => setMessages(r.data?.items?.slice(0, 5) || []))
      .catch(() => {});
  }, []);

  const cards = [
    {
      label: 'TOTAL PATIENTS',
      val: d?.totalPatients ?? '0',
      icon: Users,
      desc: 'Active registered patients',
    },
    {
      label: 'TOTAL INVOICES',
      val: d?.totalBills ?? '0',
      icon: ReceiptText,
      desc: 'Generated medical bills',
    },
    {
      label: 'COLLECTED REVENUE',
      val: d ? `₹${Number(d.totalPaid || 0).toLocaleString('en-IN')}` : '₹0',
      icon: IndianRupee,
      desc: 'Verified Razorpay settlements',
    },
    {
      label: 'PENDING DUES',
      val: d ? `₹${Number(d.totalPending || 0).toLocaleString('en-IN')}` : '₹0',
      icon: Clock3,
      desc: 'Awaiting patient settlement',
    },
  ];

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">CLINICAL OVERVIEW</span>
          <h1>Healthcare Operations Dashboard</h1>
          <p>Real-time patient census, itemized invoice billing, and verified payment collections.</p>
        </div>
        <div className="head-actions">
          <Link className="secondary link-btn" to="/messages">
            <Mail size={16} /> Patient Inquiries
          </Link>
          <Link className="secondary link-btn" to="/billing">
            <ReceiptText size={16} /> Manage Billing
          </Link>
          <Link className="primary link-btn" to="/patients">
            <Plus size={16} /> Register Patient <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>

      {err && <div className="alert">{err}</div>}

      {/* KPI Stat Cards */}
      <div className="stats">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div className="stat" key={card.label}>
              <div className="stat-top">
                <span>{card.label}</span>
                <div className="stat-icon">
                  <Icon size={18} />
                </div>
              </div>
              <strong>{card.val}</strong>
              <small style={{ color: 'var(--muted)', fontSize: '11px', display: 'block', marginTop: '6px' }}>
                {card.desc}
              </small>
            </div>
          );
        })}
      </div>

      {/* Recent Patients Table Panel */}
      <div className="panel" style={{ marginBottom: '24px' }}>
        <div className="panel-head">
          <div>
            <h2>Recently Admitted Patients</h2>
            <p>Latest electronic patient admissions and medical profiles</p>
          </div>
          <Link to="/patients">View All Patients →</Link>
        </div>

        {!d ? (
          <p className="empty">Loading clinical records…</p>
        ) : d.recentPatients.length === 0 ? (
          <div className="empty">
            <UserCheck size={32} style={{ color: 'var(--green)' }} />
            <b>No patient records yet</b>
            <span>Click "Register Patient" above to add your first admission.</span>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Patient Details</th>
                  <th>Patient ID</th>
                  <th>Phone Number</th>
                  <th>Admission Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {d.recentPatients.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            background: 'var(--mint)',
                            color: 'var(--green)',
                            display: 'grid',
                            placeItems: 'center',
                            fontWeight: '800',
                            fontSize: '12px',
                          }}
                        >
                          {(p.name || 'P')[0].toUpperCase()}
                        </div>
                        <div>
                          <b>{p.name}</b>
                          <small className="sub-id">
                            {p.age} yrs • {p.gender}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td className="mono" style={{ color: 'var(--green)', fontWeight: 700 }}>
                      {p.id.slice(0, 8).toUpperCase()}
                    </td>
                    <td>{p.phone || '—'}</td>
                    <td>{new Date(p.created_at).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                    <td>
                      <Link to="/patients" className="icon-btn" title="View Patient Details">
                        <ArrowUpRight size={16} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Contact Inquiries Panel */}
      <div className="panel">
        <div className="panel-head">
          <div>
            <h2>Recent Contact Form Inquiries</h2>
            <p>Patient messages received from "How can we help you today?"</p>
          </div>
          <Link to="/messages">View All Inquiries ({messages.length}) →</Link>
        </div>

        {messages.length === 0 ? (
          <div className="empty">
            <MessageSquare size={32} style={{ color: 'var(--green)' }} />
            <b>No inquiries received yet</b>
            <span>When patients fill out the public contact form, their messages will appear here.</span>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Sender</th>
                  <th>Subject</th>
                  <th>Message Preview</th>
                  <th>Received Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {messages.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <b>{m.name}</b>
                      <small className="sub-id">{m.email}</small>
                    </td>
                    <td>
                      <span style={{ color: 'var(--green)', fontWeight: 700 }}>{m.subject || 'Inquiry'}</span>
                    </td>
                    <td style={{ maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {m.message}
                    </td>
                    <td>
                      {new Date(m.created_at).toLocaleDateString('en-IN', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td>
                      <span className={`status ${m.status === 'unread' ? 'pending' : 'paid'}`}>
                        {m.status === 'unread' ? 'UNREAD' : 'READ'}
                      </span>
                    </td>
                    <td>
                      <Link to="/messages" className="icon-btn" title="Open in Inbox">
                        <ArrowUpRight size={16} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
