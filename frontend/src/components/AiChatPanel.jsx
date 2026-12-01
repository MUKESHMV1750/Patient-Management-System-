import React, { useEffect, useRef, useState } from 'react';
import api from '../services/api';
import {
  Bot,
  Send,
  Trash2,
  AlertTriangle,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';

const ROLE_PROMPTS = {
  patient: [
    'How do I book an appointment with a doctor?',
    'How can I pay my bill using UPI QR Code?',
    'What should I do before a fasting blood test?',
    'General self-care tips for mild fever and hydration',
  ],
  doctor: [
    'Fasting blood glucose & lipid profile patient preparation',
    'How do I toggle my Live Chat Online/Offline availability?',
    'Summarize healthy blood pressure lifestyle tips for patients',
  ],
  admin: [
    'How do I assign a Live Chat conversation to a doctor?',
    'How do UPI QR and Razorpay settlements work?',
    'How can I manage doctor usernames and roles?',
  ],
};

export default function AiChatPanel({ userRole = 'patient', userName = 'User' }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState('');
  const [permission, setPermission] = useState({ can_use_ai_chat: true, is_blocked: false });
  const endRef = useRef(null);

  const loadHistory = async () => {
    try {
      setLoading(true);
      const res = await api.get('/ai-chat/history');
      const payload = res?.data || res;
      setMessages(Array.isArray(payload?.items) ? payload.items : []);
      if (payload?.permission) setPermission(payload.permission);
    } catch (err) {
      setError(err.message || 'Unable to load AI chat history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  const sendPrompt = async (textToSend) => {
    const clean = (textToSend ?? input).trim();
    if (!clean || typing) return;
    if (permission.is_blocked || permission.can_use_ai_chat === false) {
      setError(permission.blocked_reason || 'AI Chat access is currently disabled by your administrator.');
      return;
    }

    setError('');
    setInput('');

    // Optimistic user bubble
    const tempUserId = `temp-${Date.now()}`;
    const optimisticUser = {
      id: tempUserId,
      role: 'user',
      content: clean,
      is_emergency: false,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);
    setTyping(true);

    try {
      const res = await api.post('/ai-chat/message', { message: clean });
      const payload = res?.data || res;
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== tempUserId),
        payload.userMessage,
        payload.assistantMessage,
      ]);
    } catch (err) {
      setError(err.message || 'Could not reach AI Assistant');
    } finally {
      setTyping(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendPrompt();
  };

  const handleClear = async () => {
    if (!messages.length) return;
    if (!confirm('Clear your entire AI Chat conversation history?')) return;
    try {
      await api.delete('/ai-chat/history');
      setMessages([]);
    } catch (err) {
      setError(err.message || 'Could not clear history');
    }
  };

  const suggestions = ROLE_PROMPTS[userRole] || ROLE_PROMPTS.patient;
  const isRestricted = permission.is_blocked || permission.can_use_ai_chat === false;

  return (
    <div className="ai-chat-shell">
      {/* Header */}
      <div className="ai-chat-header">
        <div className="ai-chat-title-wrap">
          <div className="ai-avatar-badge">
            <Bot size={20} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <h2>MediCare AI Health Assistant</h2>
              <span className="ai-live-pill">
                <Sparkles size={11} /> Secure Server AI
              </span>
            </div>
            <p>Ask general health questions, appointment steps, lab prep, or hospital billing queries.</p>
          </div>
        </div>

        <button
          type="button"
          className="secondary btn-sm"
          onClick={handleClear}
          disabled={!messages.length || typing}
          title="Clear AI Chat History"
        >
          <Trash2 size={14} /> Clear History
        </button>
      </div>

      {/* Medical Safety Notice */}
      <div className="ai-safety-banner">
        <ShieldCheck size={16} style={{ flexShrink: 0, color: '#126D5A' }} />
        <span>
          <b>Medical Disclaimer:</b> AI responses provide general educational information only and cannot diagnose
          conditions, prescribe medicines, or replace your doctor. For emergencies (chest pain, difficulty breathing,
          severe bleeding), call <b>108 / 112</b> immediately.
        </span>
      </div>

      {error && <div className="alert" style={{ margin: '10px 18px 0' }}>{error}</div>}

      {/* Messages Viewport */}
      <div className="ai-chat-messages">
        {loading ? (
          <div className="empty">Loading your AI assistant history…</div>
        ) : messages.length === 0 ? (
          <div className="ai-empty-state">
            <div className="ai-empty-icon">
              <Bot size={28} />
            </div>
            <h3>Hi {userName}, how can I help you today?</h3>
            <p>
              Ask about general wellness, preparing for diagnostic lab tests, booking specialists, or settling UPI QR
              invoices.
            </p>
            <div className="ai-suggestions-grid">
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  className="ai-suggestion-chip"
                  disabled={isRestricted}
                  onClick={() => sendPrompt(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => {
            const isUser = m.role === 'user';
            return (
              <div key={m.id} className={`chat-row ${isUser ? 'outgoing' : 'incoming'}`}>
                {!isUser && (
                  <div className={`chat-mini-avatar ${m.is_emergency ? 'emergency' : 'bot'}`}>
                    {m.is_emergency ? <AlertTriangle size={14} /> : <Bot size={14} />}
                  </div>
                )}

                <div
                  className={`chat-bubble ${isUser ? 'sent' : 'received'} ${
                    m.is_emergency ? 'emergency-bubble' : ''
                  }`}
                >
                  {m.is_emergency && (
                    <div className="emergency-tag">
                      <AlertTriangle size={13} /> EMERGENCY MEDICAL WARNING
                    </div>
                  )}
                  <div className="chat-bubble-text">{m.content}</div>
                  <div className="chat-bubble-meta">
                    <span>
                      {new Date(m.created_at).toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>

                {isUser && (
                  <div className="chat-mini-avatar user">
                    <User size={14} />
                  </div>
                )}
              </div>
            );
          })
        )}

        {typing && (
          <div className="chat-row incoming">
            <div className="chat-mini-avatar bot">
              <Bot size={14} />
            </div>
            <div className="chat-bubble received typing-bubble">
              <div className="typing-dots">
                <span />
                <span />
                <span />
              </div>
              <small style={{ color: 'var(--muted)', fontSize: '11px' }}>MediCare AI is typing…</small>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Quick Prompts Bar when chat has history */}
      {messages.length > 0 && !isRestricted && (
        <div className="ai-quick-bar">
          {suggestions.slice(0, 3).map((s) => (
            <button key={s} type="button" className="ai-quick-chip" onClick={() => sendPrompt(s)}>
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Composer */}
      <form className="chat-composer" onSubmit={handleSubmit}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isRestricted || typing}
          placeholder={
            isRestricted
              ? permission.blocked_reason || 'AI Chat disabled by administrator'
              : 'Ask MediCare AI about symptoms, appointments, billing, or hospital services…'
          }
        />
        <button type="submit" className="primary" disabled={isRestricted || typing || !input.trim()}>
          <Send size={15} /> Ask AI
        </button>
      </form>
    </div>
  );
}
