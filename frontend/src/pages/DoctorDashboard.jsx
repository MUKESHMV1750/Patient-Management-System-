import React, { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { logout } from '../features/auth/authSlice';
import { exportToPdf, exportToExcel } from '../utils/exportReports';
import api from '../services/api';
import { getChatSocket, disconnectChatSocket } from '../services/socket';
import AiChatPanel from '../components/AiChatPanel';
import LiveChatPanel from '../components/LiveChatPanel';
import {
  Stethoscope,
  Users,
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  FileText,
  Pill,
  Activity,
  IndianRupee,
  Plus,
  Download,
  LogOut,
  Search,
  Menu,
  X,
  Globe,
  Check,
  Send,
  Eye,
  Settings,
  Bot,
  MessageSquare,
} from 'lucide-react';

export default function DoctorDashboard() {
  const dispatch = useDispatch();
  const nav = useNavigate();
  const user = useSelector((s) => s.auth.user) || {
    name: 'Dr. Mukesh Kumar',
    email: 'dr.mukesh@medicare.in',
    specialization: 'Senior Cardiologist & Interventional Cardiology',
    qualification: 'MD, DM (Cardiology), FACC',
    experience: '14+ Years',
    consultation_fee: 650,
  };

  const [activeTab, setActiveTab] = useState('overview');
  const [mobileOpen, setMobileOpen] = useState(false);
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

  // 1. Doctor Appointments State
  const [appointments, setAppointments] = useState([
    {
      id: 'APT-1082',
      patientName: 'Rahul Sharma',
      patientPhone: '+91 98765 12345',
      time: '10:30 AM',
      date: 'Today',
      type: 'Routine Heart Checkup & ECG',
      fee: 650,
      status: 'Pending',
      symptoms: 'Occasional palpitation during climbing stairs',
    },
    {
      id: 'APT-1085',
      patientName: 'Meera Nambiar',
      patientPhone: '+91 98765 88990',
      time: '11:45 AM',
      date: 'Today',
      type: 'Hypertension Follow-up',
      fee: 650,
      status: 'Accepted',
      symptoms: 'BP 140/90, mild morning dizziness',
    },
    {
      id: 'APT-1077',
      patientName: 'Karthik Raja',
      patientPhone: '+91 98765 44332',
      time: '02:00 PM',
      date: 'Today',
      type: 'Lipid Profile Review',
      fee: 650,
      status: 'Accepted',
      symptoms: 'Post-stent 6 month routine review',
    },
    {
      id: 'APT-1060',
      patientName: 'David Miller',
      patientPhone: '+91 98765 33221',
      time: '04:30 PM',
      date: 'Yesterday',
      type: 'Angiogram Consultation',
      fee: 800,
      status: 'Completed',
      symptoms: 'Normal stress test results',
    },
    {
      id: 'APT-1044',
      patientName: 'Sneha Reddy',
      patientPhone: '+91 98765 11992',
      time: '05:15 PM',
      date: '2026-11-28',
      type: 'Cardiac Fitness Certificate',
      fee: 500,
      status: 'Cancelled',
      symptoms: 'Patient rescheduled due to travel',
    },
  ]);

  // 2. Patients List
  const [patientsList, setPatientsList] = useState([
    {
      id: 'PAT-108',
      name: 'Rahul Sharma',
      age: 42,
      gender: 'Male',
      phone: '+91 98765 12345',
      blood: 'O+',
      lastVisit: '2026-11-20',
      diagnosis: 'Mild Sinus Bradycardia',
      allergies: 'Penicillin',
    },
    {
      id: 'PAT-114',
      name: 'Meera Nambiar',
      age: 56,
      gender: 'Female',
      phone: '+91 98765 88990',
      blood: 'B+',
      lastVisit: '2026-11-15',
      diagnosis: 'Essential Hypertension',
      allergies: 'None',
    },
    {
      id: 'PAT-092',
      name: 'Karthik Raja',
      age: 49,
      gender: 'Male',
      phone: '+91 98765 44332',
      blood: 'A+',
      lastVisit: '2026-10-30',
      diagnosis: 'CAD Post-PTCA',
      allergies: 'Sulfa Drugs',
    },
  ]);
  const [patientSearch, setPatientSearch] = useState('');

  // 3. Consultation / Prescription Modal State
  const [showRxModal, setShowRxModal] = useState(false);
  const [rxForm, setRxForm] = useState({
    patientName: 'Rahul Sharma',
    diagnosis: 'Sinus Palpitations & Stress Fatigue',
    symptoms: 'Mild chest tightness on exertion',
    notes: 'Advised lifestyle modification, 20 mins brisk walk, reduce caffeine.',
    medicines: [
      { name: 'Metoprolol Succinate 25mg', dosage: '1 tablet once daily morning', duration: '30 days' },
      { name: 'Atorvastatin 10mg', dosage: '1 tablet at bedtime', duration: '30 days' },
    ],
  });

  // 4. Consultation Schedule Slots
  const [schedule, setSchedule] = useState({
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    morningShift: '09:00 AM – 01:00 PM',
    eveningShift: '04:00 PM – 07:30 PM',
    slotDuration: '20 Minutes',
    maxPatientsPerDay: 25,
    vacationMode: false,
  });

  // Logout action -> Redirect directly to Home (`/`)
  const handleLogout = () => {
    disconnectChatSocket();
    dispatch(logout());
    nav('/');
  };

  const updateAptStatus = (id, newStatus) => {
    setAppointments(
      appointments.map((a) => (a.id === id ? { ...a, status: newStatus } : a))
    );
  };

  const handleAddMedicine = () => {
    setRxForm({
      ...rxForm,
      medicines: [...rxForm.medicines, { name: '', dosage: '', duration: '7 days' }],
    });
  };

  const handleSavePrescription = (e) => {
    e.preventDefault();
    setShowRxModal(false);
    exportToPdf({
      title: 'Official Clinical Prescription & Advice (Rx)',
      subtitle: `Issued by ${user.name} · ${user.specialization}`,
      headers: ['Prescribed Medicine', 'Dosage & Frequency', 'Duration'],
      rows: rxForm.medicines.map((m) => [m.name, m.dosage, m.duration]),
    });
    alert('Prescription saved and generated as digital PDF!');
  };

  // KPI Calculations
  const totalPatientsCount = patientsList.length;
  const todaysAppointmentsCount = appointments.filter((a) => a.date === 'Today').length;
  const pendingAppointmentsCount = appointments.filter((a) => a.status === 'Pending').length;
  const completedCount = appointments.filter((a) => a.status === 'Completed').length;
  const totalEarnings = appointments
    .filter((a) => a.status === 'Completed' || a.status === 'Accepted')
    .reduce((sum, a) => sum + a.fee, 0);

  return (
    <div className="shell">
      {/* Mobile Backdrop */}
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
          DOCTOR CLINICAL PORTAL
        </div>

        <button
          className={`sidebar-tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('overview');
            setMobileOpen(false);
          }}
        >
          <Activity size={18} /> Practice Overview
        </button>

        <button
          className={`sidebar-tab-btn ${activeTab === 'appointments' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('appointments');
            setMobileOpen(false);
          }}
        >
          <Calendar size={18} /> Appointments
          {pendingAppointmentsCount > 0 && (
            <span className="tab-pill" style={{ background: '#f59e0b' }}>
              {pendingAppointmentsCount}
            </span>
          )}
        </button>

        <button
          className={`sidebar-tab-btn ${activeTab === 'patients' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('patients');
            setMobileOpen(false);
          }}
        >
          <Users size={18} /> Patient Census
        </button>

        <button
          className={`sidebar-tab-btn ${activeTab === 'prescriptions' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('prescriptions');
            setMobileOpen(false);
          }}
        >
          <Pill size={18} /> Prescriptions (Rx)
        </button>

        <button
          className={`sidebar-tab-btn ${activeTab === 'schedule' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('schedule');
            setMobileOpen(false);
          }}
        >
          <Clock size={18} /> Consultation Schedule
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
          <MessageSquare size={18} /> Live Patient Chat
          {liveChatUnread > 0 && (
            <span className="tab-pill" style={{ background: '#0284c7' }}>
              {liveChatUnread}
            </span>
          )}
        </button>

        <button
          className={`sidebar-tab-btn ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('profile');
            setMobileOpen(false);
          }}
        >
          <Stethoscope size={18} /> Doctor Profile
        </button>

        <Link to="/" className="sidebar-tab-btn" onClick={() => setMobileOpen(false)}>
          <Globe size={18} /> Public Website
        </Link>

        {/* Sidebar Footer User & Logout */}
        <div className="side-bottom">
          <div className="avatar">
            MD
          </div>
          <div className="user-meta">
            <b>{user.name}</b>
            <small>Cardiology Specialist</small>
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
            <span className="topbar-title">Dr. Mukesh Kumar · MediCare Clinical Workspace</span>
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
              OPD Status: Active &amp; Available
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
              TAB 1: PRACTICE OVERVIEW
          ======================================================== */}
          {activeTab === 'overview' && (
            <>
              <div className="page-head">
                <div>
                  <span className="eyebrow" style={{ color: '#0284c7' }}>
                    CLINICAL PRACTICE OVERVIEW
                  </span>
                  <h1>Good day, {user.name}</h1>
                  <p>Here is your daily clinical workload, patient appointments, and consultation revenue.</p>
                </div>

                <div className="head-actions">
                  <button className="primary" onClick={() => setShowRxModal(true)}>
                    <Pill size={16} /> New Prescription (Rx)
                  </button>
                  <button className="secondary" onClick={() => setActiveTab('appointments')}>
                    <Calendar size={16} /> View Appointments
                  </button>
                </div>
              </div>

              {/* KPI Cards */}
              <div className="stats">
                <div className="stat">
                  <div className="stat-top">
                    <span>TODAY'S VISITS</span>
                    <div className="stat-icon" style={{ background: '#e0f2fe', color: '#0284c7' }}>
                      <Calendar size={18} />
                    </div>
                  </div>
                  <strong>{todaysAppointmentsCount}</strong>
                  <small style={{ color: 'var(--muted)', fontSize: '11px', display: 'block', marginTop: '6px' }}>
                    Scheduled OPD patients
                  </small>
                </div>

                <div className="stat">
                  <div className="stat-top">
                    <span>PENDING APPROVAL</span>
                    <div className="stat-icon" style={{ background: '#fef3c7', color: '#d97706' }}>
                      <Clock size={18} />
                    </div>
                  </div>
                  <strong style={{ color: pendingAppointmentsCount > 0 ? '#d97706' : 'var(--ink)' }}>
                    {pendingAppointmentsCount}
                  </strong>
                  <small style={{ color: 'var(--muted)', fontSize: '11px', display: 'block', marginTop: '6px' }}>
                    Awaiting doctor confirmation
                  </small>
                </div>

                <div className="stat">
                  <div className="stat-top">
                    <span>PATIENT CENSUS</span>
                    <div className="stat-icon" style={{ background: '#dcfce7', color: '#16a34a' }}>
                      <Users size={18} />
                    </div>
                  </div>
                  <strong style={{ color: '#16a34a' }}>{totalPatientsCount}</strong>
                  <small style={{ color: 'var(--muted)', fontSize: '11px', display: 'block', marginTop: '6px' }}>
                    Assigned medical files
                  </small>
                </div>

                <div className="stat">
                  <div className="stat-top">
                    <span>ESTIMATED EARNINGS</span>
                    <div className="stat-icon" style={{ background: '#f3e8ff', color: '#7c3aed' }}>
                      <IndianRupee size={18} />
                    </div>
                  </div>
                  <strong style={{ color: '#7c3aed' }}>₹{totalEarnings.toLocaleString('en-IN')}</strong>
                  <small style={{ color: 'var(--muted)', fontSize: '11px', display: 'block', marginTop: '6px' }}>
                    Verified consultation billing
                  </small>
                </div>
              </div>

              {/* Today's Queue Panel */}
              <div className="panel" style={{ marginBottom: '24px' }}>
                <div className="panel-head">
                  <div>
                    <h2>Today's Appointment Queue</h2>
                    <p>Immediate patient consultations scheduled for today</p>
                  </div>
                  <button className="icon-btn" onClick={() => setActiveTab('appointments')}>
                    Manage All
                  </button>
                </div>

                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Time Slot</th>
                        <th>Patient Name</th>
                        <th>Symptoms / Reason</th>
                        <th>Fee</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {appointments
                        .filter((a) => a.date === 'Today')
                        .map((apt) => (
                          <tr key={apt.id}>
                            <td>
                              <b>{apt.time}</b>
                            </td>
                            <td>
                              <b>{apt.patientName}</b>
                              <small className="sub-id">📞 {apt.patientPhone}</small>
                            </td>
                            <td>{apt.type}</td>
                            <td>
                              <b>₹{apt.fee}</b>
                            </td>
                            <td>
                              <span
                                className={`status ${
                                  apt.status === 'Completed'
                                    ? 'paid'
                                    : apt.status === 'Accepted'
                                    ? 'paid'
                                    : apt.status === 'Cancelled'
                                    ? 'failed'
                                    : 'pending'
                                }`}
                              >
                                {apt.status}
                              </span>
                            </td>
                            <td>
                              <div className="actions">
                                {apt.status === 'Pending' && (
                                  <>
                                    <button
                                      className="primary btn-sm"
                                      onClick={() => updateAptStatus(apt.id, 'Accepted')}
                                    >
                                      Accept
                                    </button>
                                    <button
                                      className="secondary btn-sm"
                                      onClick={() => updateAptStatus(apt.id, 'Cancelled')}
                                    >
                                      Reject
                                    </button>
                                  </>
                                )}
                                {apt.status === 'Accepted' && (
                                  <button
                                    className="primary btn-sm"
                                    onClick={() => {
                                      updateAptStatus(apt.id, 'Completed');
                                      setRxForm({ ...rxForm, patientName: apt.patientName });
                                      setShowRxModal(true);
                                    }}
                                  >
                                    Consult &amp; Prescribe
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
            </>
          )}

          {/* ========================================================
              TAB 2: APPOINTMENT MANAGEMENT
          ======================================================== */}
          {activeTab === 'appointments' && (
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h2>All Clinical Appointments &amp; Requests</h2>
                  <p>Accept, reschedule, complete, or reject consultation bookings.</p>
                </div>
                <button
                  className="secondary"
                  onClick={() =>
                    exportToExcel({
                      title: 'Doctor Appointments List',
                      filename: 'doctor_appointments',
                      headers: ['Appointment ID', 'Patient', 'Phone', 'Date', 'Time', 'Type', 'Fee', 'Status'],
                      rows: appointments.map((a) => [
                        a.id,
                        a.patientName,
                        a.patientPhone,
                        a.date,
                        a.time,
                        a.type,
                        `₹${a.fee}`,
                        a.status,
                      ]),
                    })
                  }
                >
                  <Download size={14} /> Export Excel
                </button>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Patient</th>
                      <th>Scheduled Date &amp; Time</th>
                      <th>Consultation Reason</th>
                      <th>Fee</th>
                      <th>Status</th>
                      <th>Doctor Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.map((a) => (
                      <tr key={a.id}>
                        <td className="mono" style={{ color: '#0284c7', fontWeight: 700 }}>
                          {a.id}
                        </td>
                        <td>
                          <b>{a.patientName}</b>
                          <small className="sub-id">📞 {a.patientPhone}</small>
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
                              a.status === 'Completed' || a.status === 'Accepted'
                                ? 'paid'
                                : a.status === 'Cancelled'
                                ? 'failed'
                                : 'pending'
                            }`}
                          >
                            {a.status}
                          </span>
                        </td>
                        <td>
                          <div className="actions">
                            {a.status === 'Pending' && (
                              <>
                                <button
                                  className="primary btn-sm"
                                  onClick={() => updateAptStatus(a.id, 'Accepted')}
                                >
                                  Accept
                                </button>
                                <button
                                  className="secondary btn-sm"
                                  onClick={() => updateAptStatus(a.id, 'Cancelled')}
                                >
                                  Reject
                                </button>
                              </>
                            )}
                            {a.status === 'Accepted' && (
                              <button
                                className="primary btn-sm"
                                onClick={() => {
                                  updateAptStatus(a.id, 'Completed');
                                  setRxForm({ ...rxForm, patientName: a.patientName });
                                  setShowRxModal(true);
                                }}
                              >
                                Mark Completed &amp; Rx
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
              TAB 3: PATIENT CENSUS & MEDICAL HISTORY
          ======================================================== */}
          {activeTab === 'patients' && (
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h2>Assigned Patients &amp; Health Histories</h2>
                  <p>View confidential medical history, allergies, and past consultation logs.</p>
                </div>
              </div>

              <div className="toolbar">
                <div className="search">
                  <Search size={16} />
                  <input
                    placeholder="Search by patient name, phone, or condition…"
                    value={patientSearch}
                    onChange={(e) => setPatientSearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Patient ID</th>
                      <th>Patient Name</th>
                      <th>Age / Gender</th>
                      <th>Contact</th>
                      <th>Blood Group</th>
                      <th>Allergies</th>
                      <th>Primary Diagnosis</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {patientsList
                      .filter(
                        (p) =>
                          p.name.toLowerCase().includes(patientSearch.toLowerCase()) ||
                          p.diagnosis.toLowerCase().includes(patientSearch.toLowerCase())
                      )
                      .map((p) => (
                        <tr key={p.id}>
                          <td className="mono" style={{ color: '#0284c7', fontWeight: 700 }}>
                            {p.id}
                          </td>
                          <td>
                            <b>{p.name}</b>
                          </td>
                          <td>
                            {p.age} Yrs / {p.gender}
                          </td>
                          <td>{p.phone}</td>
                          <td>
                            <b>{p.blood}</b>
                          </td>
                          <td style={{ color: p.allergies !== 'None' ? '#dc2626' : 'var(--muted)', fontWeight: 600 }}>
                            {p.allergies}
                          </td>
                          <td>
                            <span style={{ color: 'var(--green)', fontWeight: 700 }}>{p.diagnosis}</span>
                          </td>
                          <td>
                            <button
                              className="primary btn-sm"
                              onClick={() => {
                                setRxForm({ ...rxForm, patientName: p.name });
                                setShowRxModal(true);
                              }}
                            >
                              + Prescribe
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
              TAB 4: PRESCRIPTIONS (RX)
          ======================================================== */}
          {activeTab === 'prescriptions' && (
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h2>Digital Prescription Issuance &amp; Records</h2>
                  <p>Create itemized prescriptions with dosage instructions and PDF export.</p>
                </div>
                <button className="primary" onClick={() => setShowRxModal(true)}>
                  <Plus size={16} /> Create Prescription (Rx)
                </button>
              </div>

              <div style={{ background: '#f8fafc', padding: '24px', borderRadius: '16px', border: '1px solid var(--line)' }}>
                <h3 style={{ margin: '0 0 10px', fontSize: '16px' }}>Digital Prescription Generator</h3>
                <p style={{ color: 'var(--muted)', fontSize: '13px', margin: '0 0 20px' }}>
                  Click below to compose a formal clinical prescription slip with custom medicine dosage, duration, and
                  doctor signature verification.
                </p>
                <button className="primary" onClick={() => setShowRxModal(true)}>
                  Open Prescription Pad
                </button>
              </div>
            </div>
          )}

          {/* ========================================================
              TAB 5: SCHEDULE & WORKING HOURS
          ======================================================== */}
          {activeTab === 'schedule' && (
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h2>Consultation Schedule &amp; OPD Hours</h2>
                  <p>Configure available days, morning/evening shifts, and consultation slot intervals.</p>
                </div>
              </div>

              <div className="form-grid">
                <label>
                  Morning OPD Shift
                  <input
                    type="text"
                    defaultValue={schedule.morningShift}
                    onChange={(e) => setSchedule({ ...schedule, morningShift: e.target.value })}
                  />
                </label>
                <label>
                  Evening OPD Shift
                  <input
                    type="text"
                    defaultValue={schedule.eveningShift}
                    onChange={(e) => setSchedule({ ...schedule, eveningShift: e.target.value })}
                  />
                </label>
                <label>
                  Slot Interval
                  <select
                    defaultValue={schedule.slotDuration}
                    onChange={(e) => setSchedule({ ...schedule, slotDuration: e.target.value })}
                  >
                    <option value="15 Minutes">15 Minutes</option>
                    <option value="20 Minutes">20 Minutes</option>
                    <option value="30 Minutes">30 Minutes</option>
                    <option value="45 Minutes">45 Minutes</option>
                  </select>
                </label>
                <label>
                  Daily Patient Capacity Limit
                  <input
                    type="number"
                    defaultValue={schedule.maxPatientsPerDay}
                    onChange={(e) => setSchedule({ ...schedule, maxPatientsPerDay: Number(e.target.value) })}
                  />
                </label>
                <label className="span-2">
                  Active Consultation Days
                  <input type="text" defaultValue={schedule.days.join(', ')} />
                </label>
              </div>

              <div style={{ marginTop: '20px' }}>
                <button className="primary" onClick={() => alert('Consultation schedule updated!')}>
                  Save Schedule Settings
                </button>
              </div>
            </div>
          )}

          {/* ========================================================
              TAB 6: DOCTOR PROFILE
          ======================================================== */}
          {activeTab === 'profile' && (
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h2>Doctor Professional Credentials &amp; Bio</h2>
                  <p>Manage medical qualifications, registration number, and hospital affiliation.</p>
                </div>
              </div>

              <div className="form-grid">
                <label>
                  Doctor Full Name
                  <input type="text" defaultValue={user.name} />
                </label>
                <label>
                  Official Email
                  <input type="email" defaultValue={user.email} disabled />
                </label>
                <label>
                  Specialization
                  <input type="text" defaultValue={user.specialization} />
                </label>
                <label>
                  Medical Qualifications
                  <input type="text" defaultValue={user.qualification} />
                </label>
                <label>
                  Standard Consultation Fee (₹)
                  <input type="number" defaultValue={user.consultation_fee || 650} />
                </label>
                <label>
                  Clinical Experience
                  <input type="text" defaultValue={user.experience} />
                </label>
              </div>

              <div style={{ marginTop: '24px', display: 'flex', gap: '10px' }}>
                <button className="primary" onClick={() => alert('Doctor profile saved successfully!')}>
                  Save Profile
                </button>
                <button className="secondary" onClick={handleLogout}>
                  <LogOut size={14} /> Logout (Return to Home)
                </button>
              </div>
            </div>
          )}

          {/* ========================================================
              TAB 7: AI CHAT ASSISTANT
          ======================================================== */}
          {activeTab === 'ai-chat' && (
            <AiChatPanel userRole="doctor" userName={user.name} />
          )}

          {/* ========================================================
              TAB 8: LIVE CHAT WITH PATIENTS
          ======================================================== */}
          {activeTab === 'live-chat' && (
            <LiveChatPanel user={user} onUnreadChange={setLiveChatUnread} />
          )}
        </div>
      </main>

      {/* ========================================================
          MODAL: DIGITAL PRESCRIPTION (RX) PAD
      ======================================================== */}
      {showRxModal && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={handleSavePrescription} style={{ maxWidth: '620px' }}>
            <div className="modal-head">
              <div>
                <h2>Digital Prescription Pad (Rx)</h2>
                <p>Prescribe medications, dosage frequency, and patient instructions.</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setShowRxModal(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="form-grid">
              <label>
                Patient Name
                <input
                  type="text"
                  required
                  value={rxForm.patientName}
                  onChange={(e) => setRxForm({ ...rxForm, patientName: e.target.value })}
                />
              </label>

              <label>
                Clinical Diagnosis
                <input
                  type="text"
                  required
                  value={rxForm.diagnosis}
                  onChange={(e) => setRxForm({ ...rxForm, diagnosis: e.target.value })}
                />
              </label>

              <label className="span-2">
                Symptoms &amp; Clinical Notes
                <input
                  type="text"
                  value={rxForm.symptoms}
                  onChange={(e) => setRxForm({ ...rxForm, symptoms: e.target.value })}
                />
              </label>
            </div>

            <div style={{ marginTop: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <b style={{ fontSize: '13px' }}>Prescribed Medicines</b>
                <button type="button" className="secondary btn-sm" onClick={handleAddMedicine}>
                  <Plus size={14} /> Add Medicine
                </button>
              </div>

              {rxForm.medicines.map((med, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1.4fr 1.2fr 0.8fr 30px',
                    gap: '8px',
                    marginBottom: '8px',
                    alignItems: 'center',
                  }}
                >
                  <input
                    placeholder="Medicine Name (e.g. Paracetamol 650mg)"
                    required
                    value={med.name}
                    onChange={(e) => {
                      const updated = [...rxForm.medicines];
                      updated[idx].name = e.target.value;
                      setRxForm({ ...rxForm, medicines: updated });
                    }}
                  />
                  <input
                    placeholder="Dosage (e.g. 1 tab morning)"
                    required
                    value={med.dosage}
                    onChange={(e) => {
                      const updated = [...rxForm.medicines];
                      updated[idx].dosage = e.target.value;
                      setRxForm({ ...rxForm, medicines: updated });
                    }}
                  />
                  <input
                    placeholder="Duration (e.g. 10 days)"
                    required
                    value={med.duration}
                    onChange={(e) => {
                      const updated = [...rxForm.medicines];
                      updated[idx].duration = e.target.value;
                      setRxForm({ ...rxForm, medicines: updated });
                    }}
                  />
                  {rxForm.medicines.length > 1 && (
                    <button
                      type="button"
                      className="icon-btn danger"
                      onClick={() => {
                        setRxForm({
                          ...rxForm,
                          medicines: rxForm.medicines.filter((_, i) => i !== idx),
                        });
                      }}
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div style={{ marginTop: '14px' }}>
              <label style={{ fontSize: '11px', fontWeight: 800, color: 'var(--muted)', display: 'block', marginBottom: '6px' }}>
                ADVICE &amp; DIETARY INSTRUCTIONS
              </label>
              <textarea
                rows={2}
                style={{ width: '100%', borderRadius: '8px', border: '1px solid var(--line)', padding: '10px' }}
                value={rxForm.notes}
                onChange={(e) => setRxForm({ ...rxForm, notes: e.target.value })}
              />
            </div>

            <div className="modal-actions" style={{ marginTop: '20px' }}>
              <button type="button" className="secondary" onClick={() => setShowRxModal(false)}>
                Cancel
              </button>
              <button type="submit" className="primary">
                Save &amp; Generate Prescription PDF ↗
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
