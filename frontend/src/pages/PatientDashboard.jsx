import React, { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { logout } from '../features/auth/authSlice';
import { exportToPdf } from '../utils/exportReports';
import api from '../services/api';
import { getChatSocket, disconnectChatSocket } from '../services/socket';
import AiChatPanel from '../components/AiChatPanel';
import LiveChatPanel from '../components/LiveChatPanel';
import {
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  FileText,
  Pill,
  Activity,
  ShoppingBag,
  ReceiptText,
  User,
  Plus,
  Download,
  LogOut,
  Search,
  QrCode,
  Copy,
  Check,
  Smartphone,
  Menu,
  X,
  Globe,
  Bell,
  Trash2,
  Stethoscope,
  Bot,
  MessageSquare,
} from 'lucide-react';

const UPI_ID = 'mukeshmukesh1750@okhdfcbank';

export default function PatientDashboard() {
  const dispatch = useDispatch();
  const nav = useNavigate();
  const user = useSelector((s) => s.auth.user) || {
    name: 'Rahul Sharma',
    email: 'patient@medicare.in',
    phone: '+91 98765 12345',
    blood_group: 'O+',
  };

  const [activeTab, setActiveTab] = useState('overview');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [liveChatUnread, setLiveChatUnread] = useState(0);

  useEffect(() => {
    const syncUnread = () => {
      api
        .get('/live-chat/conversations')
        .then((res) => setLiveChatUnread(res?.data?.totalUnread || 0))
        .catch(() => {});
    };
    syncUnread();
    const socket = getChatSocket();
    socket?.on('conversation:refresh', syncUnread);
    socket?.on('message:new', syncUnread);
    return () => {
      socket?.off('conversation:refresh', syncUnread);
      socket?.off('message:new', syncUnread);
    };
  }, []);

  // 1. Appointments State
  const [appointments, setAppointments] = useState([
    {
      id: 'APT-1082',
      doctor: 'Dr. Mukesh Kumar',
      department: 'Cardiology',
      date: '2026-12-05',
      time: '10:30 AM',
      type: 'Routine Heart Checkup',
      fee: 650,
      status: 'Upcoming',
    },
    {
      id: 'APT-1049',
      doctor: 'Dr. Sarah Jenkins',
      department: 'Neurology',
      date: '2026-11-20',
      time: '02:15 PM',
      type: 'Headache & Migraine Follow-up',
      fee: 700,
      status: 'Completed',
    },
    {
      id: 'APT-0988',
      doctor: 'Dr. Arun Patel',
      department: 'Orthopedics',
      date: '2026-10-15',
      time: '11:00 AM',
      type: 'Joint Pain Assessment',
      fee: 550,
      status: 'Completed',
    },
  ]);

  // Booking modal
  const [showBookModal, setShowBookModal] = useState(false);
  const [newApt, setNewApt] = useState({
    doctor: 'Dr. Mukesh Kumar',
    department: 'Cardiology',
    date: '',
    time: '10:00 AM',
    type: 'Consultation',
  });

  // 2. Prescriptions State
  const prescriptions = [
    {
      id: 'RX-8841',
      date: '2026-11-20',
      doctor: 'Dr. Sarah Jenkins (Neurology)',
      medicines: [
        { name: 'Sumatriptan 50mg', dosage: '1 tablet during onset', duration: '5 days' },
        { name: 'Propranolol 40mg', dosage: '1 tablet once daily morning', duration: '30 days' },
        { name: 'Multivitamin & Zinc', dosage: '1 capsule after meals', duration: '30 days' },
      ],
      instructions: 'Stay hydrated and reduce screen brightness during work hours.',
    },
    {
      id: 'RX-8219',
      date: '2026-10-15',
      doctor: 'Dr. Arun Patel (Orthopedics)',
      medicines: [
        { name: 'Aceclofenac + Paracetamol', dosage: '1 tablet twice daily after food', duration: '7 days' },
        { name: 'Calcium + Vit D3 60k', dosage: '1 tablet weekly', duration: '8 weeks' },
      ],
      instructions: 'Avoid heavy weight lifting. Recommended light knee extensions.',
    },
  ];

  // 3. Medical Reports State
  const [reports, setReports] = useState([
    {
      id: 'REP-702',
      title: 'Complete Blood Count (CBC) & Lipid Profile',
      category: 'Pathology & Hematology',
      date: '2026-11-18',
      doctor: 'Dr. Mukesh Kumar',
      status: 'Normal',
      fileSize: '1.8 MB',
    },
    {
      id: 'REP-655',
      title: 'Digital Chest X-Ray & ECG 12-Lead',
      category: 'Radiology & Cardiology',
      date: '2026-10-14',
      doctor: 'Dr. Mukesh Kumar',
      status: 'Verified',
      fileSize: '3.4 MB',
    },
    {
      id: 'REP-590',
      title: 'MRI Brain Contrast Screening',
      category: 'Diagnostic Neuro-Imaging',
      date: '2026-08-22',
      doctor: 'Dr. Sarah Jenkins',
      status: 'Reviewed',
      fileSize: '12.5 MB',
    },
  ]);

  // 4. Pharmacy Catalog & Cart
  const pharmacyItems = [
    { id: 'MED-1', name: 'Paracetamol 650mg', brand: 'Dolo', price: 45, stock: 'In Stock', type: 'Tablet' },
    { id: 'MED-2', name: 'Amoxicillin 500mg', brand: 'Moxikind', price: 120, stock: 'In Stock', type: 'Capsule' },
    { id: 'MED-3', name: 'Vitamin C + Zinc Chewable', brand: 'Limcee', price: 65, stock: 'In Stock', type: 'Chewable' },
    { id: 'MED-4', name: 'Cetirizine 10mg', brand: 'Cetzine', price: 38, stock: 'In Stock', type: 'Tablet' },
    { id: 'MED-5', name: 'Pantoprazole 40mg', brand: 'Pan-D', price: 140, stock: 'In Stock', type: 'Capsule' },
  ];
  const [pharmacySearch, setPharmacySearch] = useState('');
  const [cart, setCart] = useState([]);
  const [orderPlaced, setOrderPlaced] = useState(false);

  // 5. Invoices & Payments State
  const [invoices, setInvoices] = useState([
    {
      id: 'INV-PAT-901',
      service: 'Cardiology Consultation & ECG Lab',
      date: '2026-11-20',
      amount: 650,
      tax: 0,
      total: 650,
      status: 'Paid',
      method: 'UPI (mukeshmukesh1750@okhdfcbank)',
      ref: 'UPI-43289012384',
    },
    {
      id: 'INV-PAT-842',
      service: 'OPD Diagnostic Follow-up',
      date: '2026-12-05',
      amount: 500,
      tax: 0,
      total: 500,
      status: 'Pending',
      method: 'Pending UPI Settlement',
      ref: '-',
    },
  ]);
  const [selectedPayBill, setSelectedPayBill] = useState(null);

  // Logout action -> Redirect directly to Home (`/`)
  const handleLogout = () => {
    disconnectChatSocket();
    dispatch(logout());
    nav('/');
  };

  const copyUpi = () => {
    navigator.clipboard.writeText(UPI_ID);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2500);
  };

  const handleBookAppointment = (e) => {
    e.preventDefault();
    if (!newApt.date) {
      alert('Please select an appointment date');
      return;
    }
    const created = {
      id: `APT-${Math.floor(1000 + Math.random() * 9000)}`,
      doctor: newApt.doctor,
      department: newApt.department,
      date: newApt.date,
      time: newApt.time,
      type: newApt.type,
      fee: 650,
      status: 'Upcoming',
    };
    setAppointments([created, ...appointments]);
    setShowBookModal(false);
    alert(`Appointment ${created.id} booked successfully with ${created.doctor}!`);
  };

  const cancelAppointment = (id) => {
    if (confirm('Cancel this scheduled appointment?')) {
      setAppointments(
        appointments.map((a) => (a.id === id ? { ...a, status: 'Cancelled' } : a))
      );
    }
  };

  const downloadAptSlip = (apt) => {
    exportToPdf({
      title: 'Hospital OPD Appointment Receipt',
      subtitle: `Patient Booking Confirmation Slip · Appointment #${apt.id}`,
      headers: ['Field', 'Details'],
      rows: [
        ['Appointment ID', apt.id],
        ['Patient Name', user.name],
        ['Assigned Doctor', apt.doctor],
        ['Department', apt.department],
        ['Scheduled Date & Time', `${apt.date} at ${apt.time}`],
        ['Consultation Type', apt.type],
        ['Consultation Fee', `₹${apt.fee}`],
        ['Booking Status', apt.status.toUpperCase()],
      ],
    });
  };

  const downloadPrescription = (rx) => {
    exportToPdf({
      title: 'Digital Medical Prescription (Rx)',
      subtitle: `MediCare Healthcare · Consultation Reference ${rx.id}`,
      headers: ['Medicine Name', 'Dosage Instructions', 'Duration'],
      rows: rx.medicines.map((m) => [m.name, m.dosage, m.duration]),
    });
  };

  const markBillPaidViaUpi = (billId) => {
    setInvoices(
      invoices.map((inv) =>
        inv.id === billId
          ? {
              ...inv,
              status: 'Paid',
              method: `UPI (${UPI_ID})`,
              ref: `UPI-${Date.now().toString().slice(-8)}`,
            }
          : inv
      )
    );
    setSelectedPayBill(null);
    alert('Payment verified and settled! Invoice marked as Paid.');
  };

  const addToCart = (med) => {
    setCart([...cart, med]);
  };

  const checkoutCart = () => {
    setOrderPlaced(true);
    setTimeout(() => {
      setCart([]);
      setOrderPlaced(false);
      alert('Pharmacy order placed successfully! It will be dispatched from the clinic dispensary.');
    }, 1500);
  };

  // KPI Calculations
  const totalAppointments = appointments.length;
  const upcomingAppointments = appointments.filter((a) => a.status === 'Upcoming').length;
  const nextUpcomingAppointment = appointments.find((a) => a.status === 'Upcoming');
  const completedAppointments = appointments.filter((a) => a.status === 'Completed').length;
  const cancelledAppointments = appointments.filter((a) => a.status === 'Cancelled').length;
  const pendingBills = invoices.filter((i) => i.status === 'Pending').length;

  return (
    <div className="shell">
      {/* Mobile Drawer Backdrop */}
      {mobileOpen && <div className="sidebar-backdrop" onClick={() => setMobileOpen(false)} />}

      {/* Sidebar Navigation */}
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 8px 24px' }}>
          <div className="brand" style={{ padding: 0 }}>
            <span className="brand-badge">
              ✚
            </span>
            <span>
              Medi<span>Care.</span>
            </span>
          </div>
          <button className="mobile-close-btn" onClick={() => setMobileOpen(false)}>
            <X size={20} />
          </button>
        </div>

        <div className="nav-label">
          PATIENT PORTAL
        </div>

        <button
          className={`sidebar-tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('overview');
            setMobileOpen(false);
          }}
        >
          <Activity size={18} /> Overview / Health
        </button>

        <button
          className={`sidebar-tab-btn ${activeTab === 'appointments' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('appointments');
            setMobileOpen(false);
          }}
        >
          <Calendar size={18} /> My Appointments
          {upcomingAppointments > 0 && <span className="tab-pill">{upcomingAppointments}</span>}
        </button>

        <button
          className={`sidebar-tab-btn ${activeTab === 'records' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('records');
            setMobileOpen(false);
          }}
        >
          <FileText size={18} /> Medical Records
        </button>

        <button
          className={`sidebar-tab-btn ${activeTab === 'prescriptions' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('prescriptions');
            setMobileOpen(false);
          }}
        >
          <Pill size={18} /> Prescriptions
        </button>

        <button
          className={`sidebar-tab-btn ${activeTab === 'reports' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('reports');
            setMobileOpen(false);
          }}
        >
          <Activity size={18} /> Lab &amp; Test Reports
        </button>

        <button
          className={`sidebar-tab-btn ${activeTab === 'pharmacy' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('pharmacy');
            setMobileOpen(false);
          }}
        >
          <ShoppingBag size={18} /> Online Pharmacy
          {cart.length > 0 && <span className="tab-pill">{cart.length}</span>}
        </button>

        <button
          className={`sidebar-tab-btn ${activeTab === 'billing' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('billing');
            setMobileOpen(false);
          }}
        >
          <ReceiptText size={18} /> Bills &amp; UPI Pay
          {pendingBills > 0 && (
            <span className="tab-pill" style={{ background: '#f59e0b' }}>
              Pending
            </span>
          )}
        </button>

        <button
          className={`sidebar-tab-btn ${activeTab === 'ai-chat' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('ai-chat');
            setMobileOpen(false);
          }}
        >
          <Bot size={18} /> AI Chat Assistant
        </button>

        <button
          className={`sidebar-tab-btn ${activeTab === 'live-chat' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('live-chat');
            setMobileOpen(false);
          }}
        >
          <MessageSquare size={18} /> Live Doctor Chat
          {liveChatUnread > 0 && <span className="tab-pill">{liveChatUnread}</span>}
        </button>

        <button
          className={`sidebar-tab-btn ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('profile');
            setMobileOpen(false);
          }}
        >
          <User size={18} /> My Profile
        </button>

        <Link to="/" className="sidebar-tab-btn" onClick={() => setMobileOpen(false)}>
          <Globe size={18} /> Public Website
        </Link>

        {/* Sidebar Footer User & Logout */}
        <div className="side-bottom">
          <div className="avatar">
            {(user.name || 'P')[0].toUpperCase()}
          </div>
          <div className="user-meta">
            <b>{user.name}</b>
            <small>Patient #{user.id?.slice(0, 8) || 'PAT-108'}</small>
          </div>
          <button className="icon-btn danger" onClick={handleLogout} title="Logout (Go to Home)">
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      {/* Main Content View */}
      <main className="main">
        {/* Top Header */}
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button className="mobile-menu-btn" onClick={() => setMobileOpen(!mobileOpen)}>
              <Menu size={22} />
            </button>
            <span className="topbar-title">MediCare Patient Health Workspace</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                color: '#126D5A',
                background: '#e7f4f0',
                padding: '4px 10px',
                borderRadius: '16px',
              }}
            >
              Blood Group: {user.blood_group || 'O+'}
            </span>
            <button
              onClick={handleLogout}
              className="secondary"
              style={{ padding: '6px 12px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '6px' }}
              title="Logout to Home"
            >
              <LogOut size={14} /> Logout
            </button>
          </div>
        </header>

        <div className="content">
          {/* ========================================================
              TAB 1: OVERVIEW / HEALTH SUMMARY
          ======================================================== */}
          {activeTab === 'overview' && (
            <>
              <div className="page-head">
                <div>
                  <span className="eyebrow" style={{ color: '#0284c7' }}>
                    PATIENT DASHBOARD
                  </span>
                  <h1>Welcome back, {user.name}</h1>
                  <p>Track your upcoming doctor consultations, digital prescriptions, and laboratory reports.</p>
                </div>

                <div className="head-actions">
                  <button className="primary" onClick={() => setShowBookModal(true)}>
                    <Plus size={16} /> Book Appointment
                  </button>
                  <button className="secondary" onClick={() => setActiveTab('billing')}>
                    <QrCode size={16} /> Pay Invoice via UPI
                  </button>
                </div>
              </div>

              {/* KPI Cards */}
              <div className="stats">
                <div className="stat">
                  <div className="stat-top">
                    <span>TOTAL APPOINTMENTS</span>
                    <div className="stat-icon" style={{ background: '#e0f2fe', color: '#0284c7' }}>
                      <Calendar size={18} />
                    </div>
                  </div>
                  <strong>{totalAppointments}</strong>
                  <small style={{ color: 'var(--muted)', fontSize: '11px', display: 'block', marginTop: '6px' }}>
                    Consultations booked
                  </small>
                </div>

                <div className="stat">
                  <div className="stat-top">
                    <span>UPCOMING SESSIONS</span>
                    <div className="stat-icon" style={{ background: '#dcfce7', color: '#16a34a' }}>
                      <Clock size={18} />
                    </div>
                  </div>
                  <strong style={{ color: '#16a34a' }}>{upcomingAppointments}</strong>
                  <small style={{ color: 'var(--muted)', fontSize: '11px', display: 'block', marginTop: '6px' }}>
                    Scheduled visits
                  </small>
                </div>

                <div className="stat">
                  <div className="stat-top">
                    <span>LAB REPORTS</span>
                    <div className="stat-icon" style={{ background: '#f3e8ff', color: '#7c3aed' }}>
                      <Activity size={18} />
                    </div>
                  </div>
                  <strong style={{ color: '#7c3aed' }}>{reports.length}</strong>
                  <small style={{ color: 'var(--muted)', fontSize: '11px', display: 'block', marginTop: '6px' }}>
                    Verified medical diagnostics
                  </small>
                </div>

                <div className="stat">
                  <div className="stat-top">
                    <span>PENDING PAYMENTS</span>
                    <div className="stat-icon" style={{ background: '#fef3c7', color: '#d97706' }}>
                      <ReceiptText size={18} />
                    </div>
                  </div>
                  <strong style={{ color: pendingBills > 0 ? '#d97706' : 'var(--ink)' }}>{pendingBills}</strong>
                  <small style={{ color: 'var(--muted)', fontSize: '11px', display: 'block', marginTop: '6px' }}>
                    Awaiting UPI settlement
                  </small>
                </div>
              </div>

              {/* Upcoming Appointment Card */}
              {nextUpcomingAppointment && (
                <div className="upcoming-visit-card">
                  <div className="upcoming-visit-info">
                    <div className="visit-badge-row">
                      <span className="visit-pill">
                        <span className="visit-pill-dot" />
                        NEXT UPCOMING VISIT
                      </span>
                      <span className="visit-id-tag">#{nextUpcomingAppointment.id}</span>
                    </div>

                    <h2 className="upcoming-visit-title">
                      {nextUpcomingAppointment.doctor} · {nextUpcomingAppointment.department}
                    </h2>

                    <div className="visit-meta-row">
                      <span className="visit-meta-chip">
                        <Calendar size={14} /> {nextUpcomingAppointment.date}
                      </span>
                      <span className="visit-meta-chip">
                        <Clock size={14} /> {nextUpcomingAppointment.time}
                      </span>
                      <span className="visit-meta-chip">
                        <Stethoscope size={14} /> {nextUpcomingAppointment.type}
                      </span>
                    </div>
                  </div>

                  <div className="visit-actions">
                    <button
                      type="button"
                      className="visit-btn-primary"
                      onClick={() => downloadAptSlip(nextUpcomingAppointment)}
                    >
                      <Download size={15} /> Download Slip
                    </button>
                    <button
                      type="button"
                      className="visit-btn-ghost"
                      onClick={() => cancelAppointment(nextUpcomingAppointment.id)}
                    >
                      <XCircle size={15} /> Cancel Visit
                    </button>
                  </div>
                </div>
              )}

              {/* Recent Prescriptions & Reports Quick View */}
              <div className="two-col-grid">
                <div className="panel">
                  <div className="panel-head">
                    <div>
                      <h2>Recent Prescriptions</h2>
                      <p>Active medicines prescribed by your doctors</p>
                    </div>
                    <button className="icon-btn" onClick={() => setActiveTab('prescriptions')}>
                      View All
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {prescriptions.map((p) => (
                      <div
                        key={p.id}
                        style={{
                          border: '1px solid var(--line)',
                          borderRadius: '10px',
                          padding: '14px',
                          background: '#fbfdfc',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                          <b style={{ color: 'var(--green)' }}>{p.doctor}</b>
                          <small style={{ color: 'var(--muted)' }}>{p.date}</small>
                        </div>
                        <div style={{ fontSize: '12px', color: '#3b5050' }}>
                          {p.medicines.map((m, i) => (
                            <div key={i}>• {m.name} ({m.dosage})</div>
                          ))}
                        </div>
                        <button
                          className="link-btn"
                          style={{
                            marginTop: '10px',
                            fontSize: '11px',
                            fontWeight: 700,
                            color: 'var(--green)',
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            padding: 0,
                          }}
                          onClick={() => downloadPrescription(p)}
                        >
                          ↓ Download Prescription Slip (PDF)
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="panel">
                  <div className="panel-head">
                    <div>
                      <h2>Laboratory Diagnostic Reports</h2>
                      <p>Official path-lab blood tests and radiological scans</p>
                    </div>
                    <button className="icon-btn" onClick={() => setActiveTab('reports')}>
                      View All
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {reports.slice(0, 3).map((r) => (
                      <div
                        key={r.id}
                        style={{
                          border: '1px solid var(--line)',
                          borderRadius: '10px',
                          padding: '14px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <div>
                          <b>{r.title}</b>
                          <small style={{ display: 'block', color: 'var(--muted)', marginTop: '2px' }}>
                            {r.category} · {r.date}
                          </small>
                        </div>
                        <span className="status paid" style={{ fontSize: '9px' }}>
                          {r.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ========================================================
              TAB 2: APPOINTMENT MANAGEMENT
          ======================================================== */}
          {activeTab === 'appointments' && (
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h2>My Doctor Consultations &amp; Appointments</h2>
                  <p>Book new visits, reschedule, or download booking verification slips.</p>
                </div>
                <button className="primary" onClick={() => setShowBookModal(true)}>
                  <Plus size={16} /> Book New Appointment
                </button>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Appointment ID</th>
                      <th>Doctor &amp; Department</th>
                      <th>Date &amp; Time</th>
                      <th>Consultation Type</th>
                      <th>Fee</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.map((a) => (
                      <tr key={a.id}>
                        <td className="mono" style={{ color: '#0284c7', fontWeight: 700 }}>
                          {a.id}
                        </td>
                        <td>
                          <b>{a.doctor}</b>
                          <small className="sub-id">{a.department}</small>
                        </td>
                        <td>
                          <b>{a.date}</b>
                          <small className="sub-id">🕒 {a.time}</small>
                        </td>
                        <td>{a.type}</td>
                        <td>
                          <b>₹{a.fee}</b>
                        </td>
                        <td>
                          <span
                            className={`status ${
                              a.status === 'Completed' ? 'paid' : a.status === 'Cancelled' ? 'failed' : 'pending'
                            }`}
                          >
                            {a.status}
                          </span>
                        </td>
                        <td>
                          <div className="actions">
                            <button className="icon-btn" title="Download Booking Slip" onClick={() => downloadAptSlip(a)}>
                              <Download size={15} />
                            </button>
                            {a.status === 'Upcoming' && (
                              <button
                                className="icon-btn danger"
                                title="Cancel Appointment"
                                onClick={() => cancelAppointment(a.id)}
                              >
                                <XCircle size={15} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ========================================================
              TAB 3: MEDICAL RECORDS & HISTORY
          ======================================================== */}
          {activeTab === 'records' && (
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h2>Patient Medical Records &amp; Clinical History</h2>
                  <p>Confidential electronic health record, diagnosis summary, and allergy alerts.</p>
                </div>
              </div>

              <div className="detail-grid" style={{ marginBottom: '24px' }}>
                <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1px solid var(--line)' }}>
                  <small>BLOOD GROUP</small>
                  <b style={{ fontSize: '18px', color: 'var(--green)' }}>{user.blood_group || 'O Positive (O+)'}</b>
                </div>
                <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1px solid var(--line)' }}>
                  <small>KNOWN ALLERGIES</small>
                  <b style={{ color: '#dc2626' }}>Penicillin &amp; Dust Mites</b>
                </div>
                <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1px solid var(--line)' }}>
                  <small>PRIMARY PHYSICIAN</small>
                  <b>Dr. Mukesh Kumar (Cardiology)</b>
                </div>
                <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1px solid var(--line)' }}>
                  <small>EMERGENCY CONTACT</small>
                  <b>Anita Sharma (+91 98765 99887) - Spouse</b>
                </div>
              </div>

              <h3 style={{ fontSize: '15px', marginBottom: '12px' }}>Consultation &amp; Diagnosis History</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Diagnosis / Condition</th>
                      <th>Treating Doctor</th>
                      <th>Prescribed Treatment</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>2026-11-20</td>
                      <td><b>Tension-Type Migraine Headache</b></td>
                      <td>Dr. Sarah Jenkins</td>
                      <td>Beta-blocker prophylaxis &amp; hydration therapy</td>
                      <td><span className="status paid">RESOLVED</span></td>
                    </tr>
                    <tr>
                      <td>2026-10-15</td>
                      <td><b>Mild Patellofemoral Pain (Right Knee)</b></td>
                      <td>Dr. Arun Patel</td>
                      <td>NSAID short-course &amp; quadriceps strengthening</td>
                      <td><span className="status paid">IMPROVED</span></td>
                    </tr>
                    <tr>
                      <td>2026-06-10</td>
                      <td><b>Stage 1 Hypertension Evaluation</b></td>
                      <td>Dr. Mukesh Kumar</td>
                      <td>Low sodium diet, walking routine &amp; quarterly review</td>
                      <td><span className="status pending">MONITORING</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ========================================================
              TAB 4: PRESCRIPTIONS
          ======================================================== */}
          {activeTab === 'prescriptions' && (
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h2>Prescriptions &amp; Medication Schedule</h2>
                  <p>Itemized medicines, prescribed dosages, durations, and instructions.</p>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {prescriptions.map((rx) => (
                  <div
                    key={rx.id}
                    style={{
                      border: '1.5px solid var(--line)',
                      borderRadius: '16px',
                      padding: '20px',
                      background: 'white',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        borderBottom: '1px solid var(--line)',
                        paddingBottom: '12px',
                        marginBottom: '14px',
                      }}
                    >
                      <div>
                        <span className="mono" style={{ color: 'var(--green)', fontWeight: 800 }}>
                          {rx.id}
                        </span>
                        <h3 style={{ margin: '4px 0 0', fontSize: '16px' }}>{rx.doctor}</h3>
                        <small style={{ color: 'var(--muted)' }}>Issued on {rx.date}</small>
                      </div>
                      <button className="primary" onClick={() => downloadPrescription(rx)}>
                        <Download size={14} /> Download PDF
                      </button>
                    </div>

                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Medicine</th>
                            <th>Dosage &amp; Frequency</th>
                            <th>Duration</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rx.medicines.map((med, idx) => (
                            <tr key={idx}>
                              <td>
                                <b>{med.name}</b>
                              </td>
                              <td>{med.dosage}</td>
                              <td>{med.duration}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div
                      style={{
                        background: '#f8fafc',
                        padding: '10px 14px',
                        borderRadius: '8px',
                        marginTop: '12px',
                        fontSize: '12px',
                        color: 'var(--muted)',
                      }}
                    >
                      <b>Doctor Instructions:</b> {rx.instructions}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ========================================================
              TAB 5: LAB & MEDICAL REPORTS
          ======================================================== */}
          {activeTab === 'reports' && (
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h2>Laboratory Reports &amp; Diagnostic Scans</h2>
                  <p>Certified clinical pathology reports and radiological evaluations.</p>
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Report ID</th>
                      <th>Investigation Name</th>
                      <th>Department / Category</th>
                      <th>Reporting Date</th>
                      <th>Referring Doctor</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.map((rep) => (
                      <tr key={rep.id}>
                        <td className="mono" style={{ color: 'var(--green)', fontWeight: 700 }}>
                          {rep.id}
                        </td>
                        <td>
                          <b>{rep.title}</b>
                          <small className="sub-id">File: PDF ({rep.fileSize})</small>
                        </td>
                        <td>{rep.category}</td>
                        <td>{rep.date}</td>
                        <td>{rep.doctor}</td>
                        <td>
                          <span className="status paid">{rep.status}</span>
                        </td>
                        <td>
                          <button
                            className="primary btn-sm"
                            onClick={() =>
                              exportToPdf({
                                title: rep.title,
                                subtitle: `Diagnostic Investigation Report #${rep.id} · Certified by ${rep.doctor}`,
                                headers: ['Test Parameter', 'Result', 'Biological Reference', 'Unit'],
                                rows: [
                                  ['Hemoglobin', '14.2', '13.0 - 17.0', 'g/dL'],
                                  ['Total WBC Count', '6,800', '4,000 - 11,000', 'cells/cumm'],
                                  ['Total Cholesterol', '182', '< 200', 'mg/dL'],
                                  ['HDL Cholesterol', '48', '> 40', 'mg/dL'],
                                  ['Triglycerides', '135', '< 150', 'mg/dL'],
                                  ['Fasting Blood Glucose', '92', '70 - 100', 'mg/dL'],
                                ],
                              })
                            }
                          >
                            <Download size={14} /> View / Download
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ========================================================
              TAB 6: ONLINE PHARMACY
          ======================================================== */}
          {activeTab === 'pharmacy' && (
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h2>MediCare In-House Pharmacy</h2>
                  <p>Order certified genuine medications directly to your consultation record.</p>
                </div>
                {cart.length > 0 && (
                  <button className="primary" onClick={checkoutCart} disabled={orderPlaced}>
                    <ShoppingBag size={16} /> Order {cart.length} Items (₹
                    {cart.reduce((sum, item) => sum + item.price, 0)})
                  </button>
                )}
              </div>

              <div className="toolbar">
                <div className="search">
                  <Search size={16} />
                  <input
                    placeholder="Search medicines by name or composition…"
                    value={pharmacySearch}
                    onChange={(e) => setPharmacySearch(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '16px' }}>
                {pharmacyItems
                  .filter((m) => m.name.toLowerCase().includes(pharmacySearch.toLowerCase()))
                  .map((med) => (
                    <div
                      key={med.id}
                      style={{
                        border: '1px solid var(--line)',
                        borderRadius: '14px',
                        padding: '18px',
                        background: '#fbfdfc',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div>
                        <span
                          style={{
                            fontSize: '9px',
                            fontWeight: 800,
                            background: 'var(--mint)',
                            color: 'var(--green)',
                            padding: '3px 8px',
                            borderRadius: '12px',
                          }}
                        >
                          {med.type}
                        </span>
                        <h4 style={{ margin: '8px 0 2px', fontSize: '15px' }}>{med.name}</h4>
                        <small style={{ color: 'var(--muted)' }}>Brand: {med.brand}</small>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginTop: '16px',
                          borderTop: '1px solid var(--line)',
                          paddingTop: '12px',
                        }}
                      >
                        <b style={{ fontSize: '18px', color: 'var(--ink)' }}>₹{med.price}</b>
                        <button className="primary btn-sm" onClick={() => addToCart(med)}>
                          <Plus size={14} /> Add to Cart
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* ========================================================
              TAB 7: BILLING & UPI QR PAYMENTS
          ======================================================== */}
          {activeTab === 'billing' && (
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h2>Consultation Invoices &amp; Online Payments</h2>
                  <p>Pay consultation dues securely via instant UPI QR Code or download tax receipts.</p>
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Invoice ID</th>
                      <th>Service Details</th>
                      <th>Date</th>
                      <th>Total Amount</th>
                      <th>Status</th>
                      <th>Payment Reference</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.map((inv) => {
                      const isPending = inv.status === 'Pending';
                      return (
                        <tr key={inv.id}>
                          <td className="mono" style={{ color: 'var(--green)', fontWeight: 700 }}>
                            {inv.id}
                          </td>
                          <td>{inv.service}</td>
                          <td>{inv.date}</td>
                          <td>
                            <b>₹{inv.total.toFixed(2)}</b>
                          </td>
                          <td>
                            <span className={`status ${isPending ? 'pending' : 'paid'}`}>{inv.status}</span>
                          </td>
                          <td style={{ fontSize: '11px', color: 'var(--muted)' }}>{inv.ref}</td>
                          <td>
                            <div className="actions">
                              {isPending ? (
                                <button
                                  className="qr-pay-btn"
                                  onClick={() => setSelectedPayBill(inv)}
                                  title="Pay via UPI QR Code"
                                >
                                  <QrCode size={14} /> Pay via UPI QR
                                </button>
                              ) : (
                                <button
                                  className="primary btn-sm"
                                  onClick={() =>
                                    exportToPdf({
                                      title: 'Hospital Patient Invoice Receipt',
                                      subtitle: `MediCare Clinical Payment Confirmation · Invoice #${inv.id}`,
                                      headers: ['Particulars', 'Amount (INR)'],
                                      rows: [
                                        ['Invoice Reference', inv.id],
                                        ['Patient Name', user.name],
                                        ['Service Description', inv.service],
                                        ['Base Consultation Amount', `₹${inv.amount.toFixed(2)}`],
                                        ['Tax / GST', `₹${inv.tax.toFixed(2)}`],
                                        ['Total Paid', `₹${inv.total.toFixed(2)}`],
                                        ['Payment Mode', inv.method],
                                        ['Transaction UTR', inv.ref],
                                        ['Status', 'PAID & VERIFIED'],
                                      ],
                                    })
                                  }
                                >
                                  <Download size={14} /> Receipt
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ========================================================
              TAB 8: MY PROFILE
          ======================================================== */}
          {activeTab === 'profile' && (
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h2>Patient Personal Profile &amp; Emergency Details</h2>
                  <p>Manage your contact phone, residential address, and emergency contact.</p>
                </div>
              </div>

              <div className="form-grid">
                <label>
                  Full Name
                  <input type="text" defaultValue={user.name} />
                </label>
                <label>
                  Registered Email
                  <input type="email" defaultValue={user.email} disabled />
                </label>
                <label>
                  Phone Number
                  <input type="tel" defaultValue={user.phone || '+91 98765 12345'} />
                </label>
                <label>
                  Blood Group
                  <select defaultValue={user.blood_group || 'O+'}>
                    <option value="A+">A+</option>
                    <option value="B+">B+</option>
                    <option value="O+">O+</option>
                    <option value="AB+">AB+</option>
                  </select>
                </label>
                <label className="span-2">
                  Residential Address
                  <input type="text" defaultValue="Flat 402, Green Avenue, Anna Nagar, Chennai" />
                </label>
                <label>
                  Emergency Contact Person
                  <input type="text" defaultValue="Anita Sharma (Spouse)" />
                </label>
                <label>
                  Emergency Phone
                  <input type="tel" defaultValue="+91 98765 99887" />
                </label>
              </div>

              <div style={{ marginTop: '24px', display: 'flex', gap: '10px' }}>
                <button className="primary" onClick={() => alert('Profile updated successfully!')}>
                  Save Changes
                </button>
                <button className="secondary" onClick={handleLogout}>
                  <LogOut size={14} /> Logout (Return to Home)
                </button>
              </div>
            </div>
          )}

          {/* ========================================================
              TAB 9: AI HEALTH ASSISTANT
          ======================================================== */}
          {activeTab === 'ai-chat' && (
            <AiChatPanel userRole="patient" userName={user.name} />
          )}

          {/* ========================================================
              TAB 10: REAL-TIME LIVE DOCTOR CHAT
          ======================================================== */}
          {activeTab === 'live-chat' && (
            <LiveChatPanel user={user} onUnreadChange={setLiveChatUnread} />
          )}
        </div>
      </main>

      {/* ========================================================
          MODAL: BOOK NEW APPOINTMENT
      ======================================================== */}
      {showBookModal && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={handleBookAppointment}>
            <div className="modal-head">
              <div>
                <h2>Book Doctor Consultation</h2>
                <p>Select specialized department, treating doctor, date, and preferred time slot.</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setShowBookModal(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="form-grid">
              <label>
                Department
                <select
                  value={newApt.department}
                  onChange={(e) => {
                    const dept = e.target.value;
                    const doc =
                      dept === 'Cardiology'
                        ? 'Dr. Mukesh Kumar'
                        : dept === 'Neurology'
                        ? 'Dr. Sarah Jenkins'
                        : 'Dr. Arun Patel';
                    setNewApt({ ...newApt, department: dept, doctor: doc });
                  }}
                >
                  <option value="Cardiology">Cardiology &amp; Heart Care</option>
                  <option value="Neurology">Neurology &amp; Brain Health</option>
                  <option value="Orthopedics">Orthopedics &amp; Joints</option>
                  <option value="Pediatrics">Pediatrics &amp; Child Health</option>
                  <option value="Dermatology">Dermatology</option>
                </select>
              </label>

              <label>
                Treating Doctor
                <select value={newApt.doctor} onChange={(e) => setNewApt({ ...newApt, doctor: e.target.value })}>
                  <option value="Dr. Mukesh Kumar">Dr. Mukesh Kumar (Cardiologist)</option>
                  <option value="Dr. Sarah Jenkins">Dr. Sarah Jenkins (Neurologist)</option>
                  <option value="Dr. Arun Patel">Dr. Arun Patel (Orthopedist)</option>
                </select>
              </label>

              <label>
                Appointment Date *
                <input
                  type="date"
                  required
                  min={new Date().toISOString().split('T')[0]}
                  value={newApt.date}
                  onChange={(e) => setNewApt({ ...newApt, date: e.target.value })}
                />
              </label>

              <label>
                Time Slot
                <select value={newApt.time} onChange={(e) => setNewApt({ ...newApt, time: e.target.value })}>
                  <option value="09:30 AM">09:30 AM</option>
                  <option value="10:30 AM">10:30 AM</option>
                  <option value="11:30 AM">11:30 AM</option>
                  <option value="02:30 PM">02:30 PM</option>
                  <option value="04:00 PM">04:00 PM</option>
                  <option value="05:30 PM">05:30 PM</option>
                </select>
              </label>

              <label className="span-2">
                Reason for Visit / Symptoms
                <input
                  placeholder="e.g. Mild chest heaviness during workout, routine evaluation"
                  value={newApt.type}
                  onChange={(e) => setNewApt({ ...newApt, type: e.target.value })}
                />
              </label>
            </div>

            <div className="total-line">
              <span>Standard Consultation Fee:</span>
              <b>₹650.00</b>
            </div>

            <div className="modal-actions">
              <button type="button" className="secondary" onClick={() => setShowBookModal(false)}>
                Cancel
              </button>
              <button type="submit" className="primary">
                Confirm Booking ↗
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================
          MODAL: UPI QR CODE SETTLEMENT (FOR BILLING)
      ======================================================== */}
      {selectedPayBill && (
        <div className="modal-backdrop">
          <div className="modal" style={{ maxWidth: '480px' }}>
            <div className="modal-head">
              <div>
                <h2>Settle Invoice via UPI QR Code</h2>
                <p>Scan with Google Pay, PhonePe, Paytm, or BHIM</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setSelectedPayBill(null)}>
                <X size={18} />
              </button>
            </div>

            {(() => {
              const amountStr = selectedPayBill.total.toFixed(2);
              const upiUrl = `upi://pay?pa=${UPI_ID}&pn=MediCare%20PMS&am=${amountStr}&cu=INR&tn=Invoice%20${selectedPayBill.id}`;
              const qrImg = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=8&data=${encodeURIComponent(
                upiUrl
              )}`;

              return (
                <div className="qr-card-wrap">
                  <div className="qr-image-frame">
                    <img src={qrImg} alt="UPI QR Code" />
                  </div>

                  <b style={{ fontSize: '24px', color: 'var(--green)', margin: '12px 0 4px' }}>₹{amountStr}</b>
                  <small style={{ color: 'var(--muted)' }}>Payable to MediCare Healthcare</small>

                  <div className="upi-id-badge" style={{ marginTop: '14px' }}>
                    <div>
                      <small>OFFICIAL UPI ID</small>
                      <b>{UPI_ID}</b>
                    </div>
                    <button type="button" className="secondary" style={{ padding: '4px 8px' }} onClick={copyUpi}>
                      {copiedUpi ? <Check size={14} /> : <Copy size={14} />} {copiedUpi ? 'Copied' : 'Copy'}
                    </button>
                  </div>

                  <a
                    href={upiUrl}
                    className="secondary"
                    style={{ width: '100%', marginTop: '12px', justifyContent: 'center', textDecoration: 'none' }}
                  >
                    <Smartphone size={14} /> Open in Mobile UPI App
                  </a>

                  <div className="modal-actions" style={{ width: '100%', marginTop: '20px' }}>
                    <button type="button" className="secondary" onClick={() => setSelectedPayBill(null)}>
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="primary"
                      onClick={() => markBillPaidViaUpi(selectedPayBill.id)}
                    >
                      ✓ I Have Paid (Confirm Settlement)
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
