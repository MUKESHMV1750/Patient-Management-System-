import React, { useEffect, useRef, useState } from 'react';
import api from '../services/api';
import { getChatSocket, BACKEND_ORIGIN } from '../services/socket';
import {
  MessageSquare,
  Search,
  Send,
  Paperclip,
  Image as ImageIcon,
  Check,
  CheckCheck,
  User,
  Phone,
  Mail,
  Droplets,
  Shield,
  ShieldAlert,
  Ban,
  CheckCircle2,
  ArrowLeft,
  Plus,
  FileText,
  Download,
  X,
  Stethoscope,
  Power,
  Info,
} from 'lucide-react';

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

export default function LiveChatPanel({ user, onUnreadChange }) {
  const userRole = user?.role || 'patient';
  const userId = user?.sub || user?.id;

  const [adminSubTab, setAdminSubTab] = useState('monitor'); // 'monitor' | 'permissions'
  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [presence, setPresence] = useState({});
  const [myAvailability, setMyAvailability] = useState('online');
  const [myPermission, setMyPermission] = useState({ can_use_live_chat: true, is_blocked: false });
  const [allPermissions, setAllPermissions] = useState([]);

  const [search, setSearch] = useState('');
  const [filterUnreadOnly, setFilterUnreadOnly] = useState(false);
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);

  const [text, setText] = useState('');
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [typingUsers, setTypingUsers] = useState({}); // { convId: { name, role, isTyping } }
  const [showMobileInfo, setShowMobileInfo] = useState(false);
  const [showNewChatPicker, setShowNewChatPicker] = useState(false);

  const imageInputRef = useRef(null);
  const docInputRef = useRef(null);
  const endRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const activeConvRef = useRef(activeConvId);
  activeConvRef.current = activeConvId;

  const activeConv = conversations.find((c) => c.id === activeConvId) || null;

  const loadBootstrap = async () => {
    try {
      const res = await api.get('/live-chat/bootstrap');
      const data = res?.data || res;
      setDoctors(data.doctors || []);
      setPatients(data.patients || []);
      setPresence(data.presence || {});
      if (data.myAvailability) setMyAvailability(data.myAvailability);
      if (data.permission) setMyPermission(data.permission);
    } catch (err) {
      console.warn('Bootstrap error:', err.message);
    }
  };

  const loadConversations = async (searchQuery = search) => {
    try {
      const res = await api.get('/live-chat/conversations', { params: { search: searchQuery } });
      const data = res?.data || res;
      const items = Array.isArray(data?.items) ? data.items : [];
      setConversations(items);
      if (data?.permission) setMyPermission(data.permission);
      if (typeof onUnreadChange === 'function') {
        onUnreadChange(data?.totalUnread || 0);
      }
      // On desktop, auto-select first conversation if none selected
      if (!activeConvRef.current && items.length > 0 && window.innerWidth > 900) {
        setActiveConvId(items[0].id);
      }
    } catch (err) {
      setError(err.message || 'Could not load conversations');
    } finally {
      setLoadingConvs(false);
    }
  };

  const loadPermissions = async () => {
    if (userRole !== 'admin') return;
    try {
      const res = await api.get('/live-chat/permissions');
      const data = res?.data || res;
      setAllPermissions(Array.isArray(data) ? data : []);
    } catch (err) {
      console.warn('Permissions fetch error:', err.message);
    }
  };

  const loadMessages = async (convId) => {
    if (!convId) return;
    try {
      setLoadingMsgs(true);
      const res = await api.get(`/live-chat/conversations/${convId}/messages`);
      const data = res?.data || res;
      setMessages(Array.isArray(data?.messages) ? data.messages : []);

      // Mark incoming messages as read
      await api.post(`/live-chat/conversations/${convId}/read`);
      const socket = getChatSocket();
      socket?.emit('conversation:join', { conversationId: convId });
      socket?.emit('message:read', { conversationId: convId });
    } catch (err) {
      setError(err.message || 'Could not load messages');
    } finally {
      setLoadingMsgs(false);
    }
  };

  // Initial data + Socket.IO listeners
  useEffect(() => {
    loadBootstrap();
    loadConversations('');
    if (userRole === 'admin') loadPermissions();

    const socket = getChatSocket();
    if (!socket) {
      // Serverless / HTTP fallback polling when WebSockets are unavailable
      const pollTimer = setInterval(() => {
        loadConversations();
        if (activeConvRef.current) {
          api
            .get(`/live-chat/conversations/${activeConvRef.current}/messages`)
            .then((res) => {
              const list = res?.data?.messages || res?.messages;
              if (Array.isArray(list)) setMessages(list);
            })
            .catch(() => {});
        }
      }, 4500);
      return () => clearInterval(pollTimer);
    }

    const handlePresence = (map) => {
      setPresence(map || {});
    };

    const handleMessageNew = (msg) => {
      if (msg.conversation_id === activeConvRef.current) {
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        if (msg.sender_id !== userId) {
          socket.emit('message:read', { conversationId: msg.conversation_id });
        }
      }
      loadConversations();
    };

    const handleStatus = ({ conversationId, messageIds, status }) => {
      if (conversationId === activeConvRef.current) {
        setMessages((prev) =>
          prev.map((m) => (messageIds.includes(m.id) ? { ...m, delivery_status: status } : m))
        );
      }
    };

    const handleTyping = ({ conversationId, userId: typerId, name, role, isTyping }) => {
      if (typerId === userId) return;
      setTypingUsers((prev) => ({
        ...prev,
        [conversationId]: isTyping ? { name, role, isTyping: true } : null,
      }));
    };

    const handleRefresh = () => {
      loadConversations();
      if (userRole === 'admin') loadPermissions();
    };

    const handlePermUpdate = (perm) => {
      if (perm.user_id === userId) {
        setMyPermission(perm);
      }
      if (userRole === 'admin') loadPermissions();
    };

    socket.on('presence:update', handlePresence);
    socket.on('message:new', handleMessageNew);
    socket.on('message:status', handleStatus);
    socket.on('typing:update', handleTyping);
    socket.on('conversation:refresh', handleRefresh);
    socket.on('permission:updated', handlePermUpdate);

    return () => {
      socket.off('presence:update', handlePresence);
      socket.off('message:new', handleMessageNew);
      socket.off('message:status', handleStatus);
      socket.off('typing:update', handleTyping);
      socket.off('conversation:refresh', handleRefresh);
      socket.off('permission:updated', handlePermUpdate);
    };
  }, [userId, userRole]);

  // Reload conversations on search filter
  useEffect(() => {
    const t = setTimeout(() => {
      loadConversations(search);
    }, 220);
    return () => clearTimeout(t);
  }, [search]);

  // Load messages when active conversation changes
  useEffect(() => {
    if (activeConvId) {
      loadMessages(activeConvId);
    }
  }, [activeConvId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUsers]);

  const handleStartConversation = async (targetDoctorId, targetPatientId) => {
    try {
      setError('');
      const res = await api.post('/live-chat/conversations', {
        doctor_id: targetDoctorId,
        patient_id: targetPatientId,
      });
      const conv = res?.data || res;
      setShowNewChatPicker(false);
      await loadConversations();
      setActiveConvId(conv.id);
    } catch (err) {
      setError(err.message || 'Could not start conversation');
    }
  };

  const handleToggleAvailability = async () => {
    const next = myAvailability === 'online' ? 'offline' : 'online';
    try {
      await api.put('/live-chat/availability', { status: next });
      setMyAvailability(next);
      getChatSocket()?.emit('doctor:availability', { status: next });
    } catch (err) {
      setError(err.message || 'Could not update availability');
    }
  };

  const handleInputChange = (val) => {
    setText(val);
    if (!activeConvId) return;
    const socket = getChatSocket();
    socket?.emit('typing:start', { conversationId: activeConvId });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket?.emit('typing:stop', { conversationId: activeConvId });
    }, 1400);
  };

  const handleFilesSelected = (e) => {
    const chosen = Array.from(e.target.files || []);
    if (!chosen.length) return;
    setSelectedFiles((prev) => [...prev, ...chosen].slice(0, 4));
    e.target.value = '';
  };

  const removeSelectedFile = (idx) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!activeConvId || sending) return;
    if (!text.trim() && selectedFiles.length === 0) return;

    setError('');
    setSending(true);
    const socket = getChatSocket();
    socket?.emit('typing:stop', { conversationId: activeConvId });

    try {
      let res;
      if (selectedFiles.length > 0) {
        const fd = new FormData();
        fd.append('body', text.trim());
        selectedFiles.forEach((f) => fd.append('attachments', f));
        res = await api.post(`/live-chat/conversations/${activeConvId}/messages`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        res = await api.post(`/live-chat/conversations/${activeConvId}/messages`, {
          body: text.trim(),
        });
      }

      const sentMsg = res?.data || res;
      setMessages((prev) => (prev.some((m) => m.id === sentMsg.id) ? prev : [...prev, sentMsg]));
      setText('');
      setSelectedFiles([]);
      loadConversations();
    } catch (err) {
      setError(err.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  // Admin Actions
  const handleAssignDoctor = async (convId, doctorId) => {
    if (!doctorId) return;
    try {
      await api.put(`/live-chat/conversations/${convId}/assign`, { doctor_id: doctorId });
      await loadConversations();
      if (activeConvId === convId) loadMessages(convId);
    } catch (err) {
      setError(err.message || 'Failed to assign conversation');
    }
  };

  const handleToggleConvEnabled = async (conv) => {
    try {
      await api.put(`/live-chat/conversations/${conv.id}/toggle`, {
        chat_enabled: conv.chat_enabled === false,
      });
      await loadConversations();
    } catch (err) {
      setError(err.message || 'Failed to toggle conversation');
    }
  };

  const handleUpdateUserPermission = async (targetUserId, patch) => {
    try {
      await api.put(`/live-chat/permissions/${targetUserId}`, patch);
      await loadPermissions();
      await loadConversations();
    } catch (err) {
      alert(err.message || 'Failed to update permission');
    }
  };

  const handleBlockUserPrompt = async (u) => {
    const currentlyBlocked = Boolean(u.permission?.is_blocked);
    if (currentlyBlocked) {
      await handleUpdateUserPermission(u.id, { is_blocked: false, blocked_reason: '' });
      return;
    }
    const reason = prompt(
      `Block ${u.name} from Live Chat?\nOptional reason shown to user:`,
      'Inappropriate messaging behavior — contact clinic administrator.'
    );
    if (reason === null) return;
    await handleUpdateUserPermission(u.id, {
      is_blocked: true,
      blocked_reason: reason.trim() || 'Blocked by hospital administrator.',
    });
  };

  const filteredConvs = filterUnreadOnly
    ? conversations.filter((c) => c.unreadCount > 0)
    : conversations;

  const getPeerDisplay = (conv) => {
    if (!conv) return { title: 'Select Conversation', sub: '', online: false };
    if (userRole === 'patient') {
      const doc = conv.doctor;
      const online = doc ? (presence[doc.id] || doc.onlineStatus) === 'online' : false;
      return {
        title: doc?.name || 'Unassigned Doctor',
        sub: doc?.specialization || 'MediCare Specialist',
        online,
        avatarLetter: doc?.name?.replace('Dr. ', '').charAt(0) || 'D',
      };
    }
    if (userRole === 'doctor') {
      const pat = conv.patient;
      const online = pat ? (presence[pat.id] || pat.onlineStatus) === 'online' : false;
      return {
        title: pat?.name || 'Patient',
        sub: `@${pat?.username || 'patient'} · Blood: ${pat?.blood_group || 'N/A'}`,
        online,
        avatarLetter: pat?.name?.charAt(0) || 'P',
      };
    }
    // Admin view
    const pat = conv.patient;
    const doc = conv.doctor;
    const patOnline = pat ? (presence[pat.id] || pat.onlineStatus) === 'online' : false;
    return {
      title: `${pat?.name || 'Patient'} ↔ ${doc?.name || 'Unassigned'}`,
      sub: doc?.specialization || 'Doctor Assignment Pending',
      online: patOnline,
      avatarLetter: pat?.name?.charAt(0) || 'C',
    };
  };

  const activePeer = getPeerDisplay(activeConv);
  const activeTyping = activeConvId ? typingUsers[activeConvId] : null;
  const isBlockedOrDisabled =
    myPermission.is_blocked ||
    myPermission.can_use_live_chat === false ||
    (activeConv?.chat_enabled === false && userRole !== 'admin');

  return (
    <div className="live-chat-wrapper">
      {/* Admin Top Tabs */}
      {userRole === 'admin' && (
        <div className="live-chat-admin-bar">
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn-sm ${adminSubTab === 'monitor' ? 'primary' : 'secondary'}`}
              onClick={() => setAdminSubTab('monitor')}
            >
              <MessageSquare size={14} /> Active Conversations ({conversations.length})
            </button>
            <button
              type="button"
              className={`btn-sm ${adminSubTab === 'permissions' ? 'primary' : 'secondary'}`}
              onClick={() => {
                setAdminSubTab('permissions');
                loadPermissions();
              }}
            >
              <Shield size={14} /> User Permissions &amp; Moderation
            </button>
          </div>

          <span className="status paid" style={{ fontSize: '10px' }}>
            Admin Oversight Mode
          </span>
        </div>
      )}

      {/* ADMIN PERMISSIONS & MODERATION VIEW */}
      {userRole === 'admin' && adminSubTab === 'permissions' ? (
        <div className="panel" style={{ margin: 0 }}>
          <div className="panel-head">
            <div>
              <h2>Live Chat &amp; AI Permissions Management</h2>
              <p>Control chat permissions across patients and doctors, and block or unblock inappropriate accounts.</p>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Presence</th>
                  <th>Live Chat</th>
                  <th>AI Assistant</th>
                  <th>Account Moderation</th>
                </tr>
              </thead>
              <tbody>
                {allPermissions.map((u) => {
                  const isBlocked = Boolean(u.permission?.is_blocked);
                  const liveEnabled = u.permission?.can_use_live_chat !== false;
                  const aiEnabled = u.permission?.can_use_ai_chat !== false;
                  const online = (presence[u.id] || u.onlineStatus) === 'online';

                  return (
                    <tr key={u.id}>
                      <td>
                        <b>{u.name}</b>
                        <small className="sub-id">
                          @{u.username} · {u.email}
                        </small>
                      </td>
                      <td>
                        <span
                          className="status"
                          style={{
                            background: u.role === 'admin' ? '#f3e8ff' : u.role === 'doctor' ? '#e0f2fe' : '#e8f5f2',
                            color: u.role === 'admin' ? '#7c3aed' : u.role === 'doctor' ? '#0284c7' : '#126D5A',
                          }}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td>
                        <span className={`presence-pill ${online ? 'online' : 'offline'}`}>
                          ● {online ? 'Online' : 'Offline'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`btn-sm ${liveEnabled ? 'secondary' : 'danger-outline'}`}
                          disabled={u.role === 'admin'}
                          onClick={() => handleUpdateUserPermission(u.id, { can_use_live_chat: !liveEnabled })}
                        >
                          {liveEnabled ? 'Enabled' : 'Disabled'}
                        </button>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`btn-sm ${aiEnabled ? 'secondary' : 'danger-outline'}`}
                          disabled={u.role === 'admin'}
                          onClick={() => handleUpdateUserPermission(u.id, { can_use_ai_chat: !aiEnabled })}
                        >
                          {aiEnabled ? 'Enabled' : 'Disabled'}
                        </button>
                      </td>
                      <td>
                        {u.role === 'admin' ? (
                          <span style={{ fontSize: '11px', color: 'var(--muted)' }}>Protected Admin</span>
                        ) : (
                          <button
                            type="button"
                            className={`btn-sm ${isBlocked ? 'primary' : 'secondary'}`}
                            style={!isBlocked ? { color: '#b91c1c', borderColor: '#fecaca' } : {}}
                            onClick={() => handleBlockUserPrompt(u)}
                          >
                            {isBlocked ? (
                              <>
                                <CheckCircle2 size={13} /> Unblock User
                              </>
                            ) : (
                              <>
                                <Ban size={13} /> Block User
                              </>
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* WHATSAPP-STYLE MESSAGING WORKSPACE */
        <div className={`wa-shell ${activeConvId ? 'has-active' : ''} ${userRole !== 'patient' ? 'with-details' : ''}`}>
          {/* LEFT SIDEBAR: CONTACT LIST & SEARCH */}
          <aside className="wa-sidebar">
            <div className="wa-sidebar-head">
              <div>
                <h3>Live Chat</h3>
                <small>
                  {userRole === 'patient'
                    ? 'Direct consultation with available doctors'
                    : userRole === 'doctor'
                      ? 'Patient messages & real-time triage'
                      : 'Hospital-wide conversation monitor'}
                </small>
              </div>

              {userRole === 'doctor' && (
                <button
                  type="button"
                  onClick={handleToggleAvailability}
                  className={`availability-toggle ${myAvailability === 'online' ? 'online' : 'offline'}`}
                  title="Toggle Online/Offline Availability"
                >
                  <Power size={13} /> {myAvailability === 'online' ? 'Online' : 'Offline'}
                </button>
              )}

              {(userRole === 'patient' || userRole === 'admin' || userRole === 'doctor') && (
                <button
                  type="button"
                  className="primary btn-sm"
                  onClick={() => setShowNewChatPicker(!showNewChatPicker)}
                  title="Start New Conversation"
                >
                  <Plus size={14} /> New
                </button>
              )}
            </div>

            {/* Quick Start Picker */}
            {showNewChatPicker && (
              <div className="wa-new-picker">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <b style={{ fontSize: '12px' }}>
                    {userRole === 'patient' ? 'Select Available Doctor' : 'Start Patient Chat'}
                  </b>
                  <button type="button" className="icon-btn" onClick={() => setShowNewChatPicker(false)}>
                    <X size={14} />
                  </button>
                </div>
                <div className="wa-picker-list">
                  {userRole === 'patient'
                    ? doctors.map((doc) => {
                        const isOnline = (presence[doc.id] || doc.onlineStatus) === 'online';
                        return (
                          <button
                            key={doc.id}
                            type="button"
                            className="wa-picker-item"
                            onClick={() => handleStartConversation(doc.id, userId)}
                          >
                            <span className={`dot ${isOnline ? 'online' : 'offline'}`} />
                            <div style={{ textAlign: 'left', flex: 1 }}>
                              <b>{doc.name}</b>
                              <small>{doc.specialization || 'General Medicine'}</small>
                            </div>
                            <span className="picker-cta">{isOnline ? 'Online' : 'Offline'}</span>
                          </button>
                        );
                      })
                    : patients.map((pat) => (
                        <button
                          key={pat.id}
                          type="button"
                          className="wa-picker-item"
                          onClick={() =>
                            handleStartConversation(
                              userRole === 'doctor' ? userId : doctors[0]?.id,
                              pat.id
                            )
                          }
                        >
                          <span className={`dot ${(presence[pat.id] || pat.onlineStatus) === 'online' ? 'online' : 'offline'}`} />
                          <div style={{ textAlign: 'left', flex: 1 }}>
                            <b>{pat.name}</b>
                            <small>@{pat.username}</small>
                          </div>
                          <span className="picker-cta">Chat →</span>
                        </button>
                      ))}
                </div>
              </div>
            )}

            {/* Search & Unread Filter */}
            <div className="wa-search-box">
              <div className="search" style={{ maxWidth: '100%' }}>
                <Search size={15} />
                <input
                  placeholder="Search conversations or messages…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div className="wa-filter-tabs">
                <button
                  type="button"
                  className={!filterUnreadOnly ? 'active' : ''}
                  onClick={() => setFilterUnreadOnly(false)}
                >
                  All ({conversations.length})
                </button>
                <button
                  type="button"
                  className={filterUnreadOnly ? 'active' : ''}
                  onClick={() => setFilterUnreadOnly(true)}
                >
                  Unread ({conversations.filter((c) => c.unreadCount > 0).length})
                </button>
              </div>
            </div>

            {/* Available Doctors Bar for Patients */}
            {userRole === 'patient' && doctors.length > 0 && (
              <div className="wa-online-strip">
                <span className="strip-label">AVAILABLE DOCTORS</span>
                <div className="strip-chips">
                  {doctors.map((d) => {
                    const isOnline = (presence[d.id] || d.onlineStatus) === 'online';
                    return (
                      <button
                        key={d.id}
                        type="button"
                        className="doctor-chip-btn"
                        onClick={() => handleStartConversation(d.id, userId)}
                      >
                        <span className={`dot ${isOnline ? 'online' : 'offline'}`} />
                        <span>{d.name.replace('Dr. ', 'Dr.')}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Conversations List */}
            <div className="wa-conv-list">
              {loadingConvs ? (
                <div className="empty">Loading conversations…</div>
              ) : filteredConvs.length === 0 ? (
                <div className="empty" style={{ padding: '28px 14px', textAlign: 'center' }}>
                  <MessageSquare size={26} style={{ color: 'var(--green)' }} />
                  <b>No conversations found</b>
                  <span>
                    {userRole === 'patient'
                      ? 'Click "+ New" or select a doctor above to start chatting.'
                      : 'Conversations with patients will appear here.'}
                  </span>
                </div>
              ) : (
                filteredConvs.map((c) => {
                  const meta = getPeerDisplay(c);
                  const isActive = c.id === activeConvId;
                  const isConvTyping = typingUsers[c.id]?.isTyping;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      className={`wa-conv-item ${isActive ? 'active' : ''}`}
                      onClick={() => {
                        setActiveConvId(c.id);
                        setShowMobileInfo(false);
                      }}
                    >
                      <div className="wa-avatar">
                        <span>{meta.avatarLetter}</span>
                        <span className={`wa-status-dot ${meta.online ? 'online' : 'offline'}`} />
                      </div>

                      <div className="wa-conv-body">
                        <div className="wa-conv-top">
                          <b>{meta.title}</b>
                          <small>{formatTime(c.lastMessage?.created_at || c.last_message_at)}</small>
                        </div>
                        <div className="wa-conv-bottom">
                          <span className="wa-preview">
                            {isConvTyping ? (
                              <em style={{ color: 'var(--green)', fontWeight: 700 }}>typing…</em>
                            ) : c.lastMessage?.body ? (
                              c.lastMessage.body
                            ) : c.lastMessage?.attachments?.length ? (
                              `📎 ${c.lastMessage.attachments[0].file_name}`
                            ) : (
                              'Start a conversation'
                            )}
                          </span>
                          {c.unreadCount > 0 && <span className="wa-unread-badge">{c.unreadCount}</span>}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* CENTER: MESSAGE CONVERSATION */}
          <section className="wa-main">
            {!activeConv ? (
              <div className="wa-placeholder">
                <div className="ai-empty-icon">
                  <MessageSquare size={30} />
                </div>
                <h3>Select a conversation to begin</h3>
                <p>
                  Messages are delivered in real time with read receipts, typing indicators, and secure image or PDF
                  document sharing.
                </p>
              </div>
            ) : (
              <>
                {/* Top Header */}
                <div className="wa-chat-header">
                  <div className="wa-chat-peer">
                    <button
                      type="button"
                      className="wa-back-btn icon-btn"
                      onClick={() => setActiveConvId(null)}
                      title="Back to Conversations"
                    >
                      <ArrowLeft size={18} />
                    </button>

                    <div className="wa-avatar">
                      <span>{activePeer.avatarLetter}</span>
                      <span className={`wa-status-dot ${activePeer.online ? 'online' : 'offline'}`} />
                    </div>

                    <div>
                      <h4>{activePeer.title}</h4>
                      <small className={activeTyping?.isTyping ? 'typing-text' : ''}>
                        {activeTyping?.isTyping
                          ? `${activeTyping.name || 'User'} is typing…`
                          : `${activePeer.online ? 'Online' : 'Offline'} · ${activePeer.sub}`}
                      </small>
                    </div>
                  </div>

                  <div className="wa-header-actions">
                    {userRole === 'admin' && (
                      <>
                        <select
                          className="wa-assign-select"
                          value={activeConv.doctor_id || ''}
                          onChange={(e) => handleAssignDoctor(activeConv.id, e.target.value)}
                          title="Assign Conversation to Doctor"
                        >
                          <option value="">Assign Doctor…</option>
                          {doctors.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          className={`btn-sm ${activeConv.chat_enabled === false ? 'primary' : 'secondary'}`}
                          onClick={() => handleToggleConvEnabled(activeConv)}
                        >
                          {activeConv.chat_enabled === false ? 'Resume Chat' : 'Pause Chat'}
                        </button>
                      </>
                    )}

                    {userRole !== 'patient' && (
                      <button
                        type="button"
                        className="icon-btn wa-info-toggle"
                        onClick={() => setShowMobileInfo(!showMobileInfo)}
                        title="Toggle Patient Details"
                      >
                        <Info size={18} />
                      </button>
                    )}
                  </div>
                </div>

                {error && (
                  <div className="alert" style={{ margin: '10px 16px 0' }}>
                    {error}
                  </div>
                )}

                {activeConv.chat_enabled === false && (
                  <div className="wa-warning-strip">
                    <ShieldAlert size={15} /> This conversation is currently paused by an administrator.
                  </div>
                )}

                {/* Messages Feed */}
                <div className="wa-messages-feed">
                  {loadingMsgs ? (
                    <div className="empty">Loading conversation history…</div>
                  ) : messages.length === 0 ? (
                    <div className="empty">
                      <span>No messages yet. Send the first greeting or clinical attachment below.</span>
                    </div>
                  ) : (
                    messages.map((m) => {
                      const isMine = m.sender_id === userId;
                      return (
                        <div key={m.id} className={`chat-row ${isMine ? 'outgoing' : 'incoming'}`}>
                          <div className={`chat-bubble ${isMine ? 'sent' : 'received'}`}>
                            {(!isMine || userRole === 'admin') && (
                              <div className="chat-sender-tag">
                                {m.senderName || m.sender_role} · {m.sender_role}
                              </div>
                            )}

                            {m.body && <div className="chat-bubble-text">{m.body}</div>}

                            {Array.isArray(m.attachments) && m.attachments.length > 0 && (
                              <div className="chat-attachments-list">
                                {m.attachments.map((att) => {
                                  const isImage = att.mime_type?.startsWith('image/');
                                  const fullUrl = att.file_url?.startsWith('http')
                                    ? att.file_url
                                    : `${BACKEND_ORIGIN}${att.file_url}`;
                                  return isImage ? (
                                    <a
                                      key={att.id}
                                      href={fullUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="chat-image-attachment"
                                    >
                                      <img src={fullUrl} alt={att.file_name} />
                                      <span>{att.file_name}</span>
                                    </a>
                                  ) : (
                                    <a
                                      key={att.id}
                                      href={fullUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="chat-doc-attachment"
                                    >
                                      <FileText size={16} />
                                      <div>
                                        <b>{att.file_name}</b>
                                        <small>{formatBytes(att.file_size)}</small>
                                      </div>
                                      <Download size={14} />
                                    </a>
                                  );
                                })}
                              </div>
                            )}

                            <div className="chat-bubble-meta">
                              <span>{formatTime(m.created_at)}</span>
                              {isMine && (
                                <span
                                  className={`receipt-icon ${m.delivery_status === 'read' ? 'read' : ''}`}
                                  title={m.delivery_status}
                                >
                                  {m.delivery_status === 'sent' ? <Check size={13} /> : <CheckCheck size={13} />}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={endRef} />
                </div>

                {/* Selected Attachments Preview Bar */}
                {selectedFiles.length > 0 && (
                  <div className="wa-pending-files">
                    {selectedFiles.map((f, idx) => (
                      <div key={`${f.name}-${idx}`} className="pending-file-chip">
                        <FileText size={13} />
                        <span>{f.name}</span>
                        <button type="button" onClick={() => removeSelectedFile(idx)}>
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Bottom Input Bar */}
                <form className="wa-composer" onSubmit={handleSendMessage}>
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    multiple
                    hidden
                    onChange={handleFilesSelected}
                  />
                  <input
                    ref={docInputRef}
                    type="file"
                    accept=".pdf,.txt,.doc,.docx,application/pdf,text/plain"
                    multiple
                    hidden
                    onChange={handleFilesSelected}
                  />

                  <button
                    type="button"
                    className="icon-btn"
                    title="Attach Image (JPG, PNG, WEBP)"
                    disabled={isBlockedOrDisabled}
                    onClick={() => imageInputRef.current?.click()}
                  >
                    <ImageIcon size={18} />
                  </button>

                  <button
                    type="button"
                    className="icon-btn"
                    title="Attach Document (PDF, DOC, TXT)"
                    disabled={isBlockedOrDisabled}
                    onClick={() => docInputRef.current?.click()}
                  >
                    <Paperclip size={18} />
                  </button>

                  <input
                    type="text"
                    value={text}
                    onChange={(e) => handleInputChange(e.target.value)}
                    disabled={isBlockedOrDisabled || sending}
                    placeholder={
                      myPermission.is_blocked
                        ? myPermission.blocked_reason || 'Your chat access is blocked.'
                        : myPermission.can_use_live_chat === false
                          ? 'Live chat disabled by administrator.'
                          : activeConv.chat_enabled === false && userRole !== 'admin'
                            ? 'Conversation paused by administrator.'
                            : 'Type a message…'
                    }
                  />

                  <button
                    type="submit"
                    className="primary"
                    disabled={isBlockedOrDisabled || sending || (!text.trim() && selectedFiles.length === 0)}
                  >
                    <Send size={15} /> Send
                  </button>
                </form>
              </>
            )}
          </section>

          {/* RIGHT SIDEBAR: PATIENT DETAILS (For Doctor & Admin) */}
          {userRole !== 'patient' && (
            <aside className={`wa-details ${showMobileInfo ? 'mobile-show' : ''}`}>
              <div className="wa-details-head">
                <h4>Patient &amp; Thread Info</h4>
                <button type="button" className="icon-btn mobile-close-btn" onClick={() => setShowMobileInfo(false)}>
                  <X size={16} />
                </button>
              </div>

              {!activeConv?.patient ? (
                <div className="empty" style={{ padding: '24px 12px' }}>
                  <User size={24} style={{ color: 'var(--muted)' }} />
                  <span>Select a conversation to view patient details.</span>
                </div>
              ) : (
                <div className="wa-details-body">
                  <div className="wa-patient-card">
                    <div className="wa-patient-avatar">{activeConv.patient.name?.charAt(0) || 'P'}</div>
                    <b>{activeConv.patient.name}</b>
                    <small>@{activeConv.patient.username}</small>
                    <span
                      className={`presence-pill ${
                        (presence[activeConv.patient.id] || activeConv.patient.onlineStatus) === 'online'
                          ? 'online'
                          : 'offline'
                      }`}
                      style={{ marginTop: '6px' }}
                    >
                      ●{' '}
                      {(presence[activeConv.patient.id] || activeConv.patient.onlineStatus) === 'online'
                        ? 'Online Now'
                        : 'Offline'}
                    </span>
                  </div>

                  <div className="wa-info-list">
                    <div>
                      <Droplets size={14} style={{ color: '#dc2626' }} />
                      <div>
                        <small>Blood Group</small>
                        <b>{activeConv.patient.blood_group || 'O+'}</b>
                      </div>
                    </div>

                    <div>
                      <Phone size={14} style={{ color: 'var(--green)' }} />
                      <div>
                        <small>Phone Number</small>
                        <b>{activeConv.patient.phone || 'Not provided'}</b>
                      </div>
                    </div>

                    <div>
                      <Mail size={14} style={{ color: '#0284c7' }} />
                      <div>
                        <small>Email Address</small>
                        <b>{activeConv.patient.email}</b>
                      </div>
                    </div>

                    <div>
                      <Stethoscope size={14} style={{ color: '#7c3aed' }} />
                      <div>
                        <small>Assigned Doctor</small>
                        <b>{activeConv.doctor?.name || 'Unassigned'}</b>
                      </div>
                    </div>
                  </div>

                  {userRole === 'admin' && activeConv.patient && (
                    <button
                      type="button"
                      className="secondary btn-sm"
                      style={{ width: '100%', marginTop: '14px', color: '#b91c1c', borderColor: '#fecaca' }}
                      onClick={() => handleBlockUserPrompt(activeConv.patient)}
                    >
                      <Ban size={13} />{' '}
                      {activeConv.patient.permission?.is_blocked ? 'Unblock Patient' : 'Block Patient'}
                    </button>
                  )}
                </div>
              )}
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
