import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, ReceiptText, MessageSquare, Globe, LogOut, Menu, X } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../features/auth/authSlice';
import api from '../services/api';

export default function Layout() {
  const dispatch = useDispatch();
  const nav = useNavigate();
  const user = useSelector((s) => s.auth.user);
  const [unreadCount, setUnreadCount] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    api
      .get('/messages')
      .then((res) => setUnreadCount(res.data?.unreadCount || 0))
      .catch(() => {});
  }, []);

  const leave = () => {
    dispatch(logout());
    nav('/');
  };

  const closeDrawer = () => setMobileOpen(false);

  return (
    <div className="shell">
      {/* Mobile Backdrop */}
      {mobileOpen && <div className="sidebar-backdrop" onClick={closeDrawer} />}

      {/* Sidebar (Desktop fixed, Mobile sliding drawer) */}
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 8px 30px' }}>
          <div className="brand" style={{ padding: 0 }}>
            <span className="brand-badge">✚</span>
            <span>
              Medi<span>Care.</span>
            </span>
          </div>
          <button className="mobile-close-btn" onClick={closeDrawer} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <div className="nav-label">CLINICAL WORKSPACE</div>
        <NavLink to="/dashboard" end onClick={closeDrawer}>
          <LayoutDashboard size={18} /> Dashboard
        </NavLink>
        <NavLink to="/patients" onClick={closeDrawer}>
          <Users size={18} /> Patients
        </NavLink>
        <NavLink to="/billing" onClick={closeDrawer}>
          <ReceiptText size={18} /> Billing
        </NavLink>
        <NavLink to="/messages" onClick={closeDrawer}>
          <MessageSquare size={18} /> Messages
          {unreadCount > 0 && (
            <span
              style={{
                marginLeft: 'auto',
                background: 'var(--green)',
                color: 'white',
                fontSize: '10px',
                fontWeight: '800',
                padding: '2px 7px',
                borderRadius: '10px',
              }}
            >
              {unreadCount}
            </span>
          )}
        </NavLink>
        <NavLink to="/" onClick={closeDrawer}>
          <Globe size={18} /> Public Portal
        </NavLink>

        <div className="side-bottom">
          <div className="avatar">{(user?.name || 'D')[0].toUpperCase()}</div>
          <div className="user-meta">
            <b>{user?.name || 'Medical Staff'}</b>
            <small>{user?.email || 'staff@medicare.in'}</small>
          </div>
          <button className="icon-btn" onClick={leave} title="Logout">
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main">
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              className="mobile-menu-btn"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle navigation menu"
            >
              <Menu size={22} />
            </button>
            <span className="topbar-title">MediCare Clinical Management</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span className="secure">● Verified Workspace</span>
            <div className="mobile-avatar" title={user?.name || 'User'}>
              {(user?.name || 'D')[0].toUpperCase()}
            </div>
          </div>
        </header>

        <section className="content">
          <Outlet />
        </section>
      </main>
    </div>
  );
}
