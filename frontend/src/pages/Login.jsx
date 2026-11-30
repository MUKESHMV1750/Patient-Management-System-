import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { login, register, clearError } from '../features/auth/authSlice';
import api from '../services/api';
import {
  User,
  Stethoscope,
  ShieldCheck,
  LockKeyhole,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  X,
  KeyRound,
  Check,
} from 'lucide-react';

export default function Login() {
  const dispatch = useDispatch();
  const nav = useNavigate();
  const { loading, error } = useSelector((s) => s.auth);

  // Active Role Selection ('patient' | 'doctor' | 'admin' | null)
  const [selectedRole, setSelectedRole] = useState(null);

  // Form Inputs
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Patient Registration Toggle & Fields
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [bloodGroup, setBloodGroup] = useState('O+');

  // Forgot Password Modal
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotStatus, setForgotStatus] = useState('');

  // Role metadata definitions
  const roles = [
    {
      id: 'patient',
      title: 'Patient Login',
      badge: 'PATIENT PORTAL',
      subtitle: 'Personal clinical records, appointments & instant UPI billing',
      icon: User,
      color: '#087f78',
      bg: '#e8f5f2',
      demoEmail: 'patient@medicare.in',
      demoUsername: 'patient01',
      features: [
        'View personal health profile & history',
        'Book appointments with specialist doctors',
        'Access prescriptions and digital reports',
        'Settle medical bills with UPI QR Code',
      ],
      path: '/patient/dashboard',
    },
    {
      id: 'doctor',
      title: 'Doctor Login',
      badge: 'DOCTOR & CLINICIAN',
      subtitle: 'Clinical consults, appointment approval & digital prescriptions',
      icon: Stethoscope,
      color: '#0284c7',
      bg: '#e0f2fe',
      demoEmail: 'dr.mukesh@medicare.in',
      demoUsername: 'doctor01',
      features: [
        'Manage incoming appointment requests',
        'Examine patient history & allergy alerts',
        'Issue itemized digital prescriptions',
        'Manage consultation slots & earnings',
      ],
      path: '/doctor/dashboard',
    },
    {
      id: 'admin',
      title: 'Admin & Management',
      badge: 'ADMINISTRATION & CONTROL',
      subtitle: 'Hospital administration, staff, billing, records & analytics',
      icon: ShieldCheck,
      color: '#7c3aed',
      bg: '#f3e8ff',
      demoEmail: 'admin@medicare.in',
      demoUsername: 'admin01',
      features: [
        'Clinical patient records with Excel/PDF export',
        'Invoices, UPI QR settlements & Razorpay tracking',
        'Patient inquiries & contact form messaging',
        'Department, pharmacy & doctor management',
      ],
      path: '/admin/dashboard',
    },
  ];

  const activeRoleData = roles.find((r) => r.id === selectedRole);

  const fillDemoCredentials = (roleId, preferUsername = true) => {
    const r = roles.find((x) => x.id === roleId);
    if (r) {
      setEmail(preferUsername && r.demoUsername ? r.demoUsername : r.demoEmail);
      setPassword('password123');
    }
  };

  const handleSelectRole = (roleId) => {
    dispatch(clearError());
    setSelectedRole(roleId);
    setIsRegister(false);
    fillDemoCredentials(roleId, true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    dispatch(clearError());

    if (isRegister) {
      const regRes = await dispatch(
        register({
          name,
          email,
          username: email && !email.includes('@') ? email : '',
          password,
          role: selectedRole || 'patient',
          phone,
          blood_group: bloodGroup,
        })
      );
      if (register.fulfilled.match(regRes)) {
        const userRole = regRes.payload?.user?.role || selectedRole || 'patient';
        redirectToRoleDashboard(userRole);
      }
    } else {
      const r = await dispatch(login({ username: email, email, password, role: selectedRole }));
      if (login.fulfilled.match(r)) {
        const userRole = r.payload?.user?.role || selectedRole || 'admin';
        redirectToRoleDashboard(userRole);
      }
    }
  };

  const redirectToRoleDashboard = (role) => {
    if (role === 'patient') nav('/patient/dashboard');
    else if (role === 'doctor') nav('/doctor/dashboard');
    else nav('/admin/dashboard');
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setForgotStatus('sending');
    try {
      const res = await api.post('/auth/forgot-password', { email: forgotEmail });
      setForgotStatus(res.data?.message || 'Password reset link sent! Check your inbox.');
    } catch (err) {
      setForgotStatus(`Error: ${err.message || 'Email not found'}`);
    }
  };

  return (
    <div className="login-page-wrap">
      {/* Top Bar Navigation */}
      <header className="login-topbar">
        <Link to="/" className="brand" style={{ padding: 0 }}>
          <span className="brand-badge">✚</span>
          <span>
            Medi<span>Care.</span>
          </span>
        </Link>

        <Link to="/" className="login-home-link">
          <ArrowLeft size={16} /> Back to Public Portal
        </Link>
      </header>

      <main className="login-container">
        {/* ========================================================
            VIEW 1: THREE ROLE-BASED LOGIN SELECTION CARDS
        ======================================================== */}
        {!selectedRole ? (
          <div className="role-selection-view">
            <div className="role-selection-head">
              <span className="eyebrow" style={{ color: 'var(--green)' }}>
                SECURE HEALTHCARE PORTAL ACCESS
              </span>
              <h1>Choose Your Workspace Login</h1>
              <p>
                MediCare provides isolated, role-tailored dashboards for patients, clinical doctors, and hospital
                administrators.
              </p>
            </div>

            <div className="login-role-grid">
              {roles.map((r) => {
                const Icon = r.icon;
                return (
                  <div key={r.id} className="role-card">
                    <div className="role-card-top">
                      <div className="role-card-badge" style={{ background: r.bg, color: r.color }}>
                        {r.badge}
                      </div>
                      <div className="role-icon-box" style={{ background: r.bg, color: r.color }}>
                        <Icon size={28} />
                      </div>
                    </div>

                    <h2 className="role-card-title">{r.title}</h2>
                    <p className="role-card-desc">{r.subtitle}</p>

                    <div className="role-features-list">
                      <span className="features-head">WORKSPACE ACCESS:</span>
                      {r.features.map((feat, idx) => (
                        <div key={idx} className="feature-item">
                          <CheckCircle2 size={14} style={{ color: r.color, flexShrink: 0 }} />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </div>

                    <div className="role-card-bottom">
                      <button
                        className="btn primary"
                        style={{
                          width: '100%',
                          background: r.color,
                          display: 'flex',
                          justifyContent: 'center',
                          gap: '8px',
                          padding: '13px',
                          fontSize: '13px',
                        }}
                        onClick={() => handleSelectRole(r.id)}
                      >
                        Enter {r.title} <ArrowRight size={16} />
                      </button>

                      {r.id === 'patient' && (
                        <div style={{ textAlign: 'center', marginTop: '12px' }}>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedRole('patient');
                              setIsRegister(true);
                              setEmail('');
                              setPassword('');
                            }}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: 'var(--green)',
                              fontWeight: 700,
                              fontSize: '12px',
                              cursor: 'pointer',
                            }}
                          >
                            New Patient? Register Account
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="demo-credentials-banner">
              <HelpCircle size={18} style={{ color: 'var(--green)' }} />
              <div>
                <b>Instant Demo Access:</b> Click any card above to auto-fill verified test accounts with pre-loaded clinical
                data (Password: <code>password123</code>).
              </div>
            </div>
          </div>
        ) : (
          /* ========================================================
             VIEW 2: DEDICATED ROLE LOGIN FORM
          ======================================================== */
          <div className="login-form-view">
            <button
              type="button"
              className="back-to-roles-btn"
              onClick={() => {
                setSelectedRole(null);
                dispatch(clearError());
              }}
            >
              <ArrowLeft size={16} /> Choose another role
            </button>

            <form className="login-card" onSubmit={handleSubmit}>
              {/* Role Header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span
                  style={{
                    background: activeRoleData?.bg,
                    color: activeRoleData?.color,
                    padding: '4px 10px',
                    borderRadius: '20px',
                    fontSize: '10px',
                    fontWeight: 800,
                    letterSpacing: '0.8px',
                  }}
                >
                  {activeRoleData?.badge}
                </span>

                <button
                  type="button"
                  onClick={() => fillDemoCredentials(selectedRole)}
                  style={{
                    background: '#f1f7f5',
                    border: '1px solid #d2eae4',
                    color: 'var(--green)',
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '4px 8px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                  }}
                  title="Auto-fill verified demo login"
                >
                  ⚡ Fill Demo Login
                </button>
              </div>

              <h1>{isRegister ? 'Register Patient Account' : `${activeRoleData?.title}`}</h1>
              <p>
                {isRegister
                  ? 'Create your digital healthcare profile for online appointments & prescriptions'
                  : `Sign in to access your confidential ${selectedRole.toUpperCase()} clinical records.`}
              </p>

              {error && (
                <div className="alert" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <AlertCircle size={16} style={{ flexShrink: 0 }} />
                  <span>{error}</span>
                </div>
              )}

              {/* Patient Registration Fields */}
              {isRegister && (
                <>
                  <label>
                    Full Name *
                    <input
                      type="text"
                      required
                      placeholder="e.g. Rahul Sharma"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </label>

                  <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '10px' }}>
                    <label>
                      Contact Phone
                      <input
                        type="tel"
                        placeholder="+91 98765 00000"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                    </label>

                    <label>
                      Blood Group
                      <select value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)}>
                        <option value="A+">A+</option>
                        <option value="A-">A-</option>
                        <option value="B+">B+</option>
                        <option value="B-">B-</option>
                        <option value="O+">O+</option>
                        <option value="O-">O-</option>
                        <option value="AB+">AB+</option>
                        <option value="AB-">AB-</option>
                      </select>
                    </label>
                  </div>
                </>
              )}

              <label>
                Username or Email Address *
                <input
                  type="text"
                  required
                  placeholder={
                    activeRoleData?.demoUsername
                      ? `e.g. ${activeRoleData.demoUsername} or ${activeRoleData.demoEmail}`
                      : 'e.g. username or user@medicare.in'
                  }
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>

              <label>
                Password *
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    style={{ paddingRight: '40px', width: '100%' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '10px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: 'var(--muted)',
                      cursor: 'pointer',
                      padding: 0,
                      display: 'flex',
                    }}
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </label>

              {!isRegister && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
                  <label style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '6px', cursor: 'pointer', fontWeight: 600, color: 'var(--ink)' }}>
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      style={{ margin: 0, width: 'auto' }}
                    />
                    Remember me
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setForgotEmail(email || activeRoleData?.demoEmail || '');
                      setForgotStatus('');
                      setShowForgot(true);
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--green)',
                      fontWeight: 700,
                      cursor: 'pointer',
                      fontSize: '12px',
                    }}
                  >
                    Forgot Password?
                  </button>
                </div>
              )}

              <button
                type="submit"
                className="btn primary"
                disabled={loading}
                style={{
                  width: '100%',
                  marginTop: '10px',
                  padding: '13px',
                  background: activeRoleData?.color,
                }}
              >
                {loading ? 'Authenticating…' : isRegister ? 'Complete Registration ↗' : `Sign In to ${activeRoleData?.title}`}
              </button>

              {/* Toggle Patient Registration */}
              {selectedRole === 'patient' && (
                <div style={{ textAlign: 'center', marginTop: '10px', fontSize: '13px' }}>
                  {isRegister ? (
                    <span>
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => setIsRegister(false)}
                        style={{ background: 'none', border: 'none', color: 'var(--green)', fontWeight: 800, cursor: 'pointer' }}
                      >
                        Sign In
                      </button>
                    </span>
                  ) : (
                    <span>
                      New patient to MediCare?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setIsRegister(true);
                          setEmail('');
                          setPassword('');
                        }}
                        style={{ background: 'none', border: 'none', color: 'var(--green)', fontWeight: 800, cursor: 'pointer' }}
                      >
                        Register Now
                      </button>
                    </span>
                  )}
                </div>
              )}

              {selectedRole !== 'patient' && (
                <div style={{ textAlign: 'center', marginTop: '10px', fontSize: '11px', color: 'var(--muted)' }}>
                  🔒 Authorized {selectedRole.toUpperCase()} credentials only. Patient accounts cannot access this portal.
                </div>
              )}
            </form>
          </div>
        )}
      </main>

      {/* ========================================================
          FORGOT PASSWORD MODAL
      ======================================================== */}
      {showForgot && (
        <div className="modal-backdrop">
          <div className="modal" style={{ maxWidth: '440px' }}>
            <div className="modal-head">
              <div>
                <h2>Forgot Password?</h2>
                <p>Enter your registered email to reset your credentials.</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setShowForgot(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleForgotSubmit}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '11px', fontWeight: 800 }}>
                Registered Email
                <input
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="name@medicare.in"
                  style={{ padding: '10px 12px', border: '1px solid var(--line)', borderRadius: '8px' }}
                />
              </label>

              {forgotStatus && (
                <div
                  style={{
                    marginTop: '12px',
                    padding: '10px',
                    borderRadius: '8px',
                    fontSize: '12px',
                    background: forgotStatus.includes('Error') ? '#fee2e2' : '#dcfce7',
                    color: forgotStatus.includes('Error') ? '#b91c1c' : '#15803d',
                  }}
                >
                  {forgotStatus}
                </div>
              )}

              <div className="modal-actions" style={{ marginTop: '18px' }}>
                <button type="button" className="secondary" onClick={() => setShowForgot(false)}>
                  Close
                </button>
                <button type="submit" className="primary">
                  <KeyRound size={16} /> Send Reset Link
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
