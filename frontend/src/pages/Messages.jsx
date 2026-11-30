import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { Mail, Search, Trash2, CheckCircle2, Eye, X, Send, Phone, User, Clock } from 'lucide-react';

export default function Messages() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [activeMessage, setActiveMessage] = useState(null);

  const fetchMessages = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/messages');
      setMessages(res.data?.items || []);
    } catch (err) {
      setError(err.message || 'Failed to load messages');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages();
  }, []);

  const markRead = async (id) => {
    try {
      await api.patch(`/messages/${id}/read`);
      setMessages((prev) =>
        prev.map((m) => (m.id === id ? { ...m, status: 'read' } : m))
      );
      if (activeMessage && activeMessage.id === id) {
        setActiveMessage((prev) => ({ ...prev, status: 'read' }));
      }
    } catch (err) {
      console.error('Failed to mark read:', err);
    }
  };

  const deleteMessage = async (id) => {
    if (!confirm('Are you sure you want to delete this message?')) return;
    try {
      await api.delete(`/messages/${id}`);
      setMessages((prev) => prev.filter((m) => m.id !== id));
      if (activeMessage && activeMessage.id === id) {
        setActiveMessage(null);
      }
    } catch (err) {
      alert(`Could not delete message: ${err.message}`);
    }
  };

  const openMessageModal = (msg) => {
    setActiveMessage(msg);
    if (msg.status === 'unread') {
      markRead(msg.id);
    }
  };

  // Filter messages
  const filtered = messages.filter((m) => {
    const matchesSearch =
      (m.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (m.email || '').toLowerCase().includes(search.toLowerCase()) ||
      (m.phone || '').toLowerCase().includes(search.toLowerCase()) ||
      (m.subject || '').toLowerCase().includes(search.toLowerCase()) ||
      (m.message || '').toLowerCase().includes(search.toLowerCase());

    const matchesFilter =
      filterStatus === 'all' ||
      (filterStatus === 'unread' && m.status === 'unread') ||
      (filterStatus === 'read' && m.status === 'read');

    return matchesSearch && matchesFilter;
  });

  const unreadCount = messages.filter((m) => m.status === 'unread').length;

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">COMMUNICATIONS</span>
          <h1>Patient Inquiries &amp; Messages</h1>
          <p>Messages submitted through the public "How can we help you today?" contact form.</p>
        </div>
        <button className="primary" onClick={fetchMessages}>
          <Clock size={16} /> Refresh Inbox
        </button>
      </div>

      {error && <div className="alert">{error}</div>}

      {/* Toolbar */}
      <div className="toolbar">
        <div className="search">
          <Search size={16} />
          <input
            placeholder="Search inquiries by name, email, phone, or keywords…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="all">All Messages ({messages.length})</option>
          <option value="unread">Unread Only ({unreadCount})</option>
          <option value="read">Read ({messages.length - unreadCount})</option>
        </select>
      </div>

      {/* Messages Table Panel */}
      <div className="panel">
        <div className="panel-head">
          <div>
            <h2>Inbox ({filtered.length})</h2>
            <p>
              {unreadCount > 0
                ? `You have ${unreadCount} unread inquiry from patients.`
                : 'All patient inquiries are up to date.'}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="empty">Loading patient inquiries…</div>
        ) : filtered.length === 0 ? (
          <div className="empty">
            <Mail size={32} style={{ color: 'var(--green)' }} />
            <b>No inquiries found</b>
            <span>
              {search || filterStatus !== 'all'
                ? 'Try clearing search filters.'
                : 'When visitors submit the "How can we help you today?" form, messages appear here.'}
            </span>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Status</th>
                  <th>Sender</th>
                  <th>Subject</th>
                  <th>Message Preview</th>
                  <th>Received</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((msg) => {
                  const isUnread = msg.status === 'unread';
                  return (
                    <tr
                      key={msg.id}
                      style={{
                        background: isUnread ? '#f4faf8' : 'transparent',
                        fontWeight: isUnread ? '600' : 'normal',
                      }}
                    >
                      <td>
                        <span
                          className={`status ${isUnread ? 'pending' : 'paid'}`}
                          style={{ fontSize: '9px', padding: '3px 8px' }}
                        >
                          {isUnread ? 'NEW / UNREAD' : 'READ'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div
                            style={{
                              width: '30px',
                              height: '30px',
                              borderRadius: '50%',
                              background: 'var(--mint)',
                              color: 'var(--green)',
                              display: 'grid',
                              placeItems: 'center',
                              fontWeight: '800',
                              fontSize: '12px',
                            }}
                          >
                            {(msg.name || 'P')[0].toUpperCase()}
                          </div>
                          <div>
                            <b>{msg.name}</b>
                            <small className="sub-id">{msg.email}</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span style={{ color: 'var(--green)', fontWeight: 700 }}>{msg.subject || 'Inquiry'}</span>
                        {msg.phone && <small className="sub-id">📞 {msg.phone}</small>}
                      </td>
                      <td style={{ maxWidth: '320px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {msg.message}
                      </td>
                      <td>
                        {new Date(msg.created_at).toLocaleDateString('en-IN', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td>
                        <div className="actions">
                          <button
                            className="icon-btn"
                            title="View Full Message"
                            onClick={() => openMessageModal(msg)}
                          >
                            <Eye size={16} />
                          </button>
                          {isUnread && (
                            <button
                              className="icon-btn"
                              title="Mark as Read"
                              onClick={() => markRead(msg.id)}
                            >
                              <CheckCircle2 size={16} style={{ color: 'var(--green)' }} />
                            </button>
                          )}
                          <a
                            href={`mailto:${msg.email}?subject=Re: ${encodeURIComponent(msg.subject || 'MediCare Inquiry')}`}
                            className="icon-btn"
                            title="Reply via Email"
                          >
                            <Send size={15} />
                          </a>
                          <button
                            className="icon-btn danger"
                            title="Delete Message"
                            onClick={() => deleteMessage(msg.id)}
                          >
                            <Trash2 size={16} />
                          </button>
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

      {/* Full Message Details Modal */}
      {activeMessage && (
        <div className="modal-backdrop">
          <div className="modal" style={{ maxWidth: '580px' }}>
            <div className="modal-head">
              <div>
                <h2>Inquiry Details</h2>
                <p>
                  Received on{' '}
                  {new Date(activeMessage.created_at).toLocaleString('en-IN', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setActiveMessage(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="detail-grid">
              <div>
                <small>Sender Full Name</small>
                <b>
                  <User size={14} style={{ display: 'inline', marginRight: 4, verticalAlign: 'middle' }} />
                  {activeMessage.name}
                </b>
              </div>
              <div>
                <small>Email Address</small>
                <b>
                  <Mail size={14} style={{ display: 'inline', marginRight: 4, verticalAlign: 'middle' }} />
                  {activeMessage.email}
                </b>
              </div>
              <div>
                <small>Contact Phone</small>
                <b>
                  <Phone size={14} style={{ display: 'inline', marginRight: 4, verticalAlign: 'middle' }} />
                  {activeMessage.phone || 'Not provided'}
                </b>
              </div>
              <div>
                <small>Subject / Department</small>
                <b style={{ color: 'var(--green)' }}>{activeMessage.subject || 'General Inquiry'}</b>
              </div>
            </div>

            <div style={{ marginTop: '20px' }}>
              <label style={{ fontSize: '11px', fontWeight: 800, color: 'var(--muted)', display: 'block', marginBottom: '8px' }}>
                MESSAGE CONTENT
              </label>
              <div
                style={{
                  background: 'var(--bg)',
                  border: '1px solid var(--line)',
                  borderRadius: '10px',
                  padding: '16px',
                  fontSize: '13px',
                  lineHeight: '1.6',
                  whiteSpace: 'pre-wrap',
                  color: 'var(--ink)',
                }}
              >
                {activeMessage.message}
              </div>
            </div>

            <div className="modal-actions" style={{ marginTop: '24px' }}>
              <button
                type="button"
                className="icon-btn danger"
                style={{ marginRight: 'auto' }}
                onClick={() => deleteMessage(activeMessage.id)}
              >
                <Trash2 size={16} /> Delete
              </button>
              <a
                href={`mailto:${activeMessage.email}?subject=Re: ${encodeURIComponent(activeMessage.subject || 'MediCare Inquiry')}`}
                className="primary"
                style={{ textDecoration: 'none' }}
              >
                <Send size={15} /> Reply via Email
              </a>
              <button type="button" className="secondary" onClick={() => setActiveMessage(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
