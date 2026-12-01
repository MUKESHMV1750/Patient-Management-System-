import React, { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { logout } from '../features/auth/authSlice';
import { fetchPatients, deletePatient } from '../features/patients/patientSlice';
import { fetchBills, createBill, removeBill } from '../features/billing/billingSlice';
import api from '../services/api';
import { exportToExcel, exportToPdf } from '../utils/exportReports';
import { getChatSocket, disconnectChatSocket } from '../services/socket';
import AiChatPanel from '../components/AiChatPanel';
import LiveChatPanel from '../components/LiveChatPanel';
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  UserCheck,
  UserPlus,
  ShieldCheck,
  Key,
  Calendar,
  FileText,
  ReceiptText,
  MessageSquare,
  Building2,
  BarChart3,
  ShieldAlert,
  LogOut,
  Plus,
  Trash2,
  Edit,
  Download,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  IndianRupee,
  Menu,
  X,
  Globe,
  QrCode,
  Copy,
  Check,
  Send,
  Eye,
  EyeOff,
  AlertCircle,
  FileSpreadsheet,
  ArrowRightLeft,
  RefreshCw,
  Lock,
  Shield,
  Bot,
  MessagesSquare,
} from 'lucide-react';

const UPI_ID = 'mukeshmukesh1750@okhdfcbank';

export default function AdminDashboard({ initialModule = 'overview' }) {
  const dispatch = useDispatch();
  const nav = useNavigate();
  const user = useSelector((s) => s.auth.user) || {
    name: 'Super Administrator',
    email: 'admin@medicare.in',
    role: 'admin',
  };

  const [activeModule, setActiveModule] = useState(initialModule);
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

  // Redux Store Data
  const { items: patientsList, loading: patientsLoading } = useSelector((s) => s.patients);
  const { items: billsList, loading: billsLoading } = useSelector((s) => s.billing);

  // Messages / Inquiries Data
  const [messagesList, setMessagesList] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);

  // Doctors Management Data
  const [doctorsList, setDoctorsList] = useState([
    {
      id: 'DOC-01',
      name: 'Dr. Mukesh Kumar',
      email: 'dr.mukesh@medicare.in',
      department: 'Cardiology',
      specialization: 'Interventional Cardiology',
      experience: '14 Years',
      fee: 650,
      phone: '+91 98765 23456',
      status: 'Verified & Active',
    },
    {
      id: 'DOC-02',
      name: 'Dr. Sarah Jenkins',
      email: 'dr.sarah@medicare.in',
      department: 'Neurology',
      specialization: 'Neurological Disorders',
      experience: '11 Years',
      fee: 700,
      phone: '+91 98765 34567',
      status: 'Verified & Active',
    },
    {
      id: 'DOC-03',
      name: 'Dr. Arun Patel',
      email: 'dr.arun@medicare.in',
      department: 'Orthopedics',
      specialization: 'Joint Replacement & Spine',
      experience: '16 Years',
      fee: 550,
      phone: '+91 98765 45678',
      status: 'Verified & Active',
    },
  ]);

  // Staff Management Data
  const [staffList, setStaffList] = useState([
    { id: 'STF-01', name: 'Priya Sundaram', role: 'Head Receptionist', email: 'priya@medicare.in', phone: '+91 98765 88112', status: 'Active' },
    { id: 'STF-02', name: 'Vikram Singh', role: 'Billing Supervisor', email: 'vikram@medicare.in', phone: '+91 98765 88113', status: 'Active' },
    { id: 'STF-03', name: 'Ananya Roy', role: 'Clinical Nurse Manager', email: 'ananya@medicare.in', phone: '+91 98765 88114', status: 'Active' },
  ]);

  // Appointments Management Data
  const [allAppointments, setAllAppointments] = useState([
    { id: 'APT-1082', patient: 'Rahul Sharma', doctor: 'Dr. Mukesh Kumar', dept: 'Cardiology', date: '2026-12-05', time: '10:30 AM', fee: 650, status: 'Confirmed' },
    { id: 'APT-1085', patient: 'Meera Nambiar', doctor: 'Dr. Mukesh Kumar', dept: 'Cardiology', date: '2026-12-05', time: '11:45 AM', fee: 650, status: 'Confirmed' },
    { id: 'APT-1049', patient: 'Karthik Raja', doctor: 'Dr. Sarah Jenkins', dept: 'Neurology', date: '2026-11-20', time: '02:15 PM', fee: 700, status: 'Completed' },
    { id: 'APT-1044', patient: 'Sneha Reddy', doctor: 'Dr. Arun Patel', dept: 'Orthopedics', date: '2026-11-28', time: '05:15 PM', fee: 500, status: 'Cancelled' },
  ]);

  // Clinical Records Data
  const [clinicalRecords, setClinicalRecords] = useState([
    { sNo: 1, patId: 'PAT-108', patName: 'Rahul Sharma', docName: 'Dr. Mukesh Kumar', dept: 'Cardiology', diagnosis: 'Mild Sinus Bradycardia', date: '2026-11-20', status: 'Active' },
    { sNo: 2, patId: 'PAT-114', patName: 'Meera Nambiar', docName: 'Dr. Mukesh Kumar', dept: 'Cardiology', diagnosis: 'Essential Hypertension', date: '2026-11-15', status: 'Active' },
    { sNo: 3, patId: 'PAT-092', patName: 'Karthik Raja', docName: 'Dr. Sarah Jenkins', dept: 'Neurology', diagnosis: 'Migraine with Aura', date: '2026-10-30', status: 'Follow-up' },
    { sNo: 4, patId: 'PAT-079', patName: 'Anita Roy', docName: 'Dr. Arun Patel', dept: 'Orthopedics', diagnosis: 'Knee Osteoarthritis Grade II', date: '2026-10-18', status: 'Under Treatment' },
  ]);

  // Invoices & Settlements Data
  const [settlementInvoices, setSettlementInvoices] = useState([
    { id: 'INV-101', patient: 'Rahul Sharma', date: '2026-11-20', base: 600, tax: 50, total: 650, method: 'UPI (QR Code)', txnId: 'UPI-43289012384', paymentStatus: 'Paid', settlementStatus: 'Settled' },
    { id: 'INV-102', patient: 'Meera Nambiar', date: '2026-11-15', base: 650, tax: 0, total: 650, method: 'Razorpay PG', txnId: 'pay_Nmb9102Kjd', paymentStatus: 'Paid', settlementStatus: 'Settled' },
    { id: 'INV-103', patient: 'Karthik Raja', date: '2026-10-30', base: 700, tax: 0, total: 700, method: 'Cash', txnId: 'CASH-REC-1092', paymentStatus: 'Paid', settlementStatus: 'Settled' },
    { id: 'INV-104', patient: 'Sneha Reddy', date: '2026-12-05', base: 500, tax: 0, total: 500, method: 'UPI (mukeshmukesh1750@okhdfcbank)', txnId: '-', paymentStatus: 'Pending', settlementStatus: 'Pending' },
  ]);

  // Departments List
  const [departments, setDepartments] = useState([
    { id: 'DPT-1', name: 'Cardiology', head: 'Dr. Mukesh Kumar', rooms: 6, doctors: 4, activePatients: 48 },
    { id: 'DPT-2', name: 'Neurology', head: 'Dr. Sarah Jenkins', rooms: 4, doctors: 3, activePatients: 32 },
    { id: 'DPT-3', name: 'Orthopedics', head: 'Dr. Arun Patel', rooms: 5, doctors: 4, activePatients: 41 },
    { id: 'DPT-4', name: 'Pediatrics', head: 'Dr. Priya Varma', rooms: 4, doctors: 2, activePatients: 29 },
  ]);

  // Modals & UI Controls
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [showDoctorModal, setShowDoctorModal] = useState(false);
  const [showReplyModal, setShowReplyModal] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [qrModalBill, setQrModalBill] = useState(null);

  // New Invoice Form
  const [newInv, setNewInv] = useState({
    patient: 'Rahul Sharma',
    service: 'OPD Consultation',
    base: 500,
    tax: 0,
    method: 'UPI', // 'UPI', 'Cash', 'Razorpay'
  });

  // Search Filters
  const [recordSearch, setRecordSearch] = useState('');
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [inquirySearch, setInquirySearch] = useState('');

  // User & Doctor Account Management State
  const [usersList, setUsersList] = useState([
    {
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Super Administrator',
      username: 'admin01',
      email: 'admin@medicare.in',
      role: 'admin',
      status: 'active',
      phone: '+91 98765 34567',
      department: 'Executive Clinic Administration',
    },
    {
      id: '22222222-2222-4222-8222-222222222222',
      name: 'Dr. Mukesh Kumar',
      username: 'doctor01',
      email: 'dr.mukesh@medicare.in',
      role: 'doctor',
      status: 'active',
      specialization: 'Senior Cardiologist & Internal Medicine',
      phone: '+91 98765 23456',
      consultation_fee: 650,
    },
    {
      id: '44444444-4444-4444-8444-444444444444',
      name: 'Dr. Priya Ananya',
      username: 'doctor02',
      email: 'dr.priya@medicare.in',
      role: 'doctor',
      status: 'active',
      specialization: 'Consultant Neurologist & Stroke Specialist',
      phone: '+91 98765 45678',
      consultation_fee: 700,
    },
    {
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Rahul Sharma',
      username: 'patient01',
      email: 'patient@medicare.in',
      role: 'patient',
      status: 'active',
      phone: '+91 98765 12345',
      blood_group: 'O+',
    },
  ]);
  const [usersLoading, setUsersLoading] = useState(false);

  // Doctor Accounts Search & Modals
  const [doctorSearch, setDoctorSearch] = useState('');
  const [showCreateDoctorModal, setShowCreateDoctorModal] = useState(false);
  const [doctorForm, setDoctorForm] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    specialization: 'Cardiology & General Medicine',
    phone: '',
    status: 'active',
  });
  const [showEditDoctorModal, setShowEditDoctorModal] = useState(null);
  const [showResetDoctorPwModal, setShowResetDoctorPwModal] = useState(null);
  const [resetDoctorPw, setResetDoctorPw] = useState('');
  const [confirmDoctorPw, setConfirmDoctorPw] = useState('');
  const [showPwEye, setShowPwEye] = useState(false);

  // User Role Management Search & Modals
  const [roleSearch, setRoleSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [showRoleModal, setShowRoleModal] = useState(null);
  const [selectedNewRole, setSelectedNewRole] = useState('doctor');
  const [roleConfirmed, setRoleConfirmed] = useState(false);

  // Fetch users from API
  const fetchUsers = async () => {
    try {
      setUsersLoading(true);
      const res = await api.get('/admin/users');
      const data = res.data?.data || res.data || res;
      if (Array.isArray(data) && data.length) {
        setUsersList(data);
      }
    } catch (e) {
      console.warn('Could not load /admin/users from server, using local list:', e.message);
    } finally {
      setUsersLoading(false);
    }
  };

  // Fetch initial data
  const loadData = () => {
    dispatch(fetchPatients());
    dispatch(fetchBills());
    fetchUsers();
    setMessagesLoading(true);
    api
      .get('/messages')
      .then((res) => setMessagesList(res.data?.items || []))
      .catch(() => {})
      .finally(() => setMessagesLoading(false));
  };

  useEffect(() => {
    loadData();
  }, [dispatch]);

  // Doctor Account Management Handlers
  const handleCreateDoctorAccount = async (e) => {
    e.preventDefault();
    if (!doctorForm.name?.trim() || !doctorForm.username?.trim() || !doctorForm.password) {
      alert('Doctor name, username, and password are required');
      return;
    }
    if (doctorForm.password.length < 6) {
      alert('Password must be at least 6 characters long');
      return;
    }
    try {
      const res = await api.post('/admin/users', { ...doctorForm, role: 'doctor' });
      const created = res.data?.data || res.data || res;
      setUsersList((prev) => [created, ...prev.filter((u) => u.id !== created.id)]);
      setShowCreateDoctorModal(false);
      setDoctorForm({
        name: '',
        username: '',
        email: '',
        password: '',
        specialization: 'Cardiology & General Medicine',
        phone: '',
        status: 'active',
      });
      alert(`Doctor account for ${created.name} (${created.username}) created successfully!`);
    } catch (err) {
      alert(`Failed to create doctor account: ${err.message || 'Error occurred'}`);
    }
  };

  const handleUpdateDoctorAccount = async (e) => {
    e.preventDefault();
    if (!showEditDoctorModal) return;
    try {
      const res = await api.put(`/admin/users/${showEditDoctorModal.id}`, showEditDoctorModal);
      const updated = res.data?.data || res.data || res;
      setUsersList((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setShowEditDoctorModal(null);
      alert('Doctor account updated successfully!');
    } catch (err) {
      alert(`Update failed: ${err.message}`);
    }
  };

  const handleResetDoctorPassword = async (e) => {
    e.preventDefault();
    if (!showResetDoctorPwModal) return;
    if (!resetDoctorPw || resetDoctorPw.length < 6) {
      alert('Password must be at least 6 characters long');
      return;
    }
    if (resetDoctorPw !== confirmDoctorPw) {
      alert('Passwords do not match');
      return;
    }
    try {
      await api.put(`/admin/users/${showResetDoctorPwModal.id}/reset-password`, {
        new_password: resetDoctorPw,
      });
      alert(`Password has been reset successfully for ${showResetDoctorPwModal.name}!`);
      setShowResetDoctorPwModal(null);
      setResetDoctorPw('');
      setConfirmDoctorPw('');
    } catch (err) {
      alert(`Failed to reset password: ${err.message}`);
    }
  };

  const handleToggleUserStatus = async (userObj) => {
    try {
      const res = await api.put(`/admin/users/${userObj.id}/status`);
      const updated = res.data?.data || res.data || res;
      setUsersList((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    } catch (err) {
      alert(`Failed to update status: ${err.message}`);
    }
  };

  const handleDeleteUserAccount = async (userObj) => {
    if (userObj.role === 'admin' && usersList.filter((u) => u.role === 'admin').length <= 1) {
      alert('Cannot delete the primary administrator account.');
      return;
    }
    if (confirm(`Are you sure you want to delete ${userObj.name} (${userObj.username})? This action cannot be undone.`)) {
      try {
        await api.delete(`/admin/users/${userObj.id}`);
        setUsersList((prev) => prev.filter((u) => u.id !== userObj.id));
        alert(`Account ${userObj.username} deleted successfully.`);
      } catch (err) {
        alert(`Failed to delete account: ${err.message}`);
      }
    }
  };

  const handleSaveRoleChange = async () => {
    if (!showRoleModal) return;
    if (!roleConfirmed) {
      alert('Please check the confirmation box before saving the role change.');
      return;
    }
    try {
      const res = await api.put(`/admin/users/${showRoleModal.id}/role`, { role: selectedNewRole });
      const updated = res.data?.data || res.data || res;
      setUsersList((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      alert(`Role successfully changed from ${showRoleModal.role.toUpperCase()} to ${selectedNewRole.toUpperCase()} for ${showRoleModal.name}!`);
      setShowRoleModal(null);
      setRoleConfirmed(false);
    } catch (err) {
      alert(`Failed to update role: ${err.message}`);
    }
  };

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

  const handleCreateInvoice = (e) => {
    e.preventDefault();
    const total = Number(newInv.base) + Number(newInv.tax);
    const created = {
      id: `INV-${Math.floor(100 + Math.random() * 900)}`,
      patient: newInv.patient,
      date: new Date().toISOString().split('T')[0],
      base: Number(newInv.base),
      tax: Number(newInv.tax),
      total,
      method: newInv.method === 'UPI' ? `UPI (${UPI_ID})` : newInv.method,
      txnId: newInv.method === 'Cash' ? `CASH-${Date.now().toString().slice(-6)}` : '-',
      paymentStatus: newInv.method === 'Cash' ? 'Paid' : 'Pending',
      settlementStatus: newInv.method === 'Cash' ? 'Settled' : 'Pending',
    };
    setSettlementInvoices([created, ...settlementInvoices]);
    setShowInvoiceModal(false);

    if (newInv.method === 'UPI') {
      setQrModalBill(created);
    } else {
      alert(`Invoice ${created.id} generated successfully!`);
    }
  };

  const handleReplyMessage = (e) => {
    e.preventDefault();
    if (!showReplyModal) return;
    setMessagesList(
      messagesList.map((m) =>
        m.id === showReplyModal.id ? { ...m, status: 'Replied', reply: replyText } : m
      )
    );
    window.open(
      `mailto:${showReplyModal.email}?subject=Re: ${encodeURIComponent(
        showReplyModal.subject || 'MediCare Inquiry'
      )}&body=${encodeURIComponent(replyText)}`,
      '_blank'
    );
    setShowReplyModal(null);
    setReplyText('');
    alert('Reply email triggered and inquiry status marked as Replied!');
  };

  const resolveInquiry = (id) => {
    setMessagesList(messagesList.map((m) => (m.id === id ? { ...m, status: 'Resolved' } : m)));
  };

  return (
    <div className="shell">
      {/* Mobile Drawer Backdrop */}
      {mobileOpen && <div className="sidebar-backdrop" onClick={() => setMobileOpen(false)} />}

      {/* Admin Sidebar Navigation */}
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 8px 20px' }}>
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
          ADMINISTRATION WORKSPACE
        </div>

        <button
          className={`sidebar-tab-btn ${activeModule === 'overview' ? 'active' : ''}`}
          onClick={() => {
            setActiveModule('overview');
            setMobileOpen(false);
          }}
        >
          <LayoutDashboard size={17} /> 1. Overview
        </button>

        <button
          className={`sidebar-tab-btn ${activeModule === 'patients' ? 'active' : ''}`}
          onClick={() => {
            setActiveModule('patients');
            setMobileOpen(false);
          }}
        >
          <Users size={17} /> 2. Patient Management
        </button>

        <button
          className={`sidebar-tab-btn ${activeModule === 'doctor-accounts' ? 'active' : ''}`}
          onClick={() => {
            setActiveModule('doctor-accounts');
            setMobileOpen(false);
          }}
        >
          <UserPlus size={17} /> 3. Doctor Accounts
        </button>

        <button
          className={`sidebar-tab-btn ${activeModule === 'role-management' ? 'active' : ''}`}
          onClick={() => {
            setActiveModule('role-management');
            setMobileOpen(false);
          }}
        >
          <ShieldCheck size={17} /> 4. User Role Management
        </button>

        <button
          className={`sidebar-tab-btn ${activeModule === 'doctors' ? 'active' : ''}`}
          onClick={() => {
            setActiveModule('doctors');
            setMobileOpen(false);
          }}
        >
          <Stethoscope size={17} /> 5. Doctor Profiles
        </button>

        <button
          className={`sidebar-tab-btn ${activeModule === 'staff' ? 'active' : ''}`}
          onClick={() => {
            setActiveModule('staff');
            setMobileOpen(false);
          }}
        >
          <UserCheck size={17} /> 6. Staff Management
        </button>

        <button
          className={`sidebar-tab-btn ${activeModule === 'appointments' ? 'active' : ''}`}
          onClick={() => {
            setActiveModule('appointments');
            setMobileOpen(false);
          }}
        >
          <Calendar size={17} /> 7. Appointments
        </button>

        <button
          className={`sidebar-tab-btn ${activeModule === 'records' ? 'active' : ''}`}
          onClick={() => {
            setActiveModule('records');
            setMobileOpen(false);
          }}
        >
          <FileText size={17} /> 8. Clinical Records
        </button>

        <button
          className={`sidebar-tab-btn ${activeModule === 'billing' ? 'active' : ''}`}
          onClick={() => {
            setActiveModule('billing');
            setMobileOpen(false);
          }}
        >
          <ReceiptText size={17} /> 9. Invoices &amp; Razorpay
        </button>

        <button
          className={`sidebar-tab-btn ${activeModule === 'messages' ? 'active' : ''}`}
          onClick={() => {
            setActiveModule('messages');
            setMobileOpen(false);
          }}
        >
          <MessageSquare size={17} /> 10. Inquiries &amp; Messages
          {messagesList.filter((m) => m.status === 'unread').length > 0 && (
            <span className="tab-pill" style={{ background: '#7c3aed' }}>
              {messagesList.filter((m) => m.status === 'unread').length}
            </span>
          )}
        </button>

        <button
          className={`sidebar-tab-btn ${activeModule === 'departments' ? 'active' : ''}`}
          onClick={() => {
            setActiveModule('departments');
            setMobileOpen(false);
          }}
        >
          <Building2 size={17} /> 11. Departments
        </button>

        <button
          className={`sidebar-tab-btn ${activeModule === 'reports' ? 'active' : ''}`}
          onClick={() => {
            setActiveModule('reports');
            setMobileOpen(false);
          }}
        >
          <BarChart3 size={17} /> 12. Reports &amp; Analytics
        </button>

        <button
          className={`sidebar-tab-btn ${activeModule === 'ai-chat' ? 'active' : ''}`}
          onClick={() => {
            setActiveModule('ai-chat');
            setMobileOpen(false);
          }}
        >
          <Bot size={17} /> 13. AI Chat
        </button>

        <button
          className={`sidebar-tab-btn ${activeModule === 'live-chat' ? 'active' : ''}`}
          onClick={() => {
            setActiveModule('live-chat');
            setMobileOpen(false);
          }}
        >
          <MessagesSquare size={17} /> 14. Live Chat
          {liveChatUnread > 0 && (
            <span className="tab-pill" style={{ background: '#7c3aed' }}>
              {liveChatUnread}
            </span>
          )}
        </button>

        <Link to="/" className="sidebar-tab-btn" onClick={() => setMobileOpen(false)}>
          <Globe size={17} /> Public Portal
        </Link>

        {/* Sidebar Footer User & Logout */}
        <div className="side-bottom">
          <div className="avatar">
            SA
          </div>
          <div className="user-meta">
            <b>{user.name}</b>
            <small>Administrator</small>
          </div>
          <button className="icon-btn danger" onClick={handleLogout} title="Logout (Go to Home)">
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main">
        {/* Top Header */}
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button className="mobile-menu-btn" onClick={() => setMobileOpen(!mobileOpen)}>
              <Menu size={22} />
            </button>
            <span className="topbar-title">MediCare Admin &amp; Management Control Centre</span>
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
              Role: System Superadmin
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
              MODULE 1: OVERVIEW DASHBOARD
          ======================================================== */}
          {activeModule === 'overview' && (
            <>
              <div className="page-head">
                <div>
                  <span className="eyebrow" style={{ color: '#7c3aed' }}>
                    EXECUTIVE SUMMARY
                  </span>
                  <h1>Hospital Operations &amp; Management</h1>
                  <p>Consolidated statistics for clinical patient census, medical doctors, revenue, and public inquiries.</p>
                </div>

                <div className="head-actions">
                  <button className="primary" onClick={() => setShowInvoiceModal(true)}>
                    <Plus size={16} /> Generate Invoice
                  </button>
                  <button className="secondary" onClick={() => setActiveModule('reports')}>
                    <BarChart3 size={16} /> Reports &amp; Analytics
                  </button>
                </div>
              </div>

              {/* KPI Stats */}
              <div className="stats">
                <div className="stat">
                  <div className="stat-top">
                    <span>TOTAL PATIENTS</span>
                    <div className="stat-icon" style={{ background: '#e0f2fe', color: '#0284c7' }}>
                      <Users size={18} />
                    </div>
                  </div>
                  <strong>{patientsList.length || 18}</strong>
                  <small style={{ color: 'var(--muted)', fontSize: '11px', display: 'block', marginTop: '6px' }}>
                    Registered electronic files
                  </small>
                </div>

                <div className="stat">
                  <div className="stat-top">
                    <span>ACTIVE DOCTORS</span>
                    <div className="stat-icon" style={{ background: '#dcfce7', color: '#16a34a' }}>
                      <Stethoscope size={18} />
                    </div>
                  </div>
                  <strong style={{ color: '#16a34a' }}>{doctorsList.length}</strong>
                  <small style={{ color: 'var(--muted)', fontSize: '11px', display: 'block', marginTop: '6px' }}>
                    Consulting specialists
                  </small>
                </div>

                <div className="stat">
                  <div className="stat-top">
                    <span>TOTAL APPOINTMENTS</span>
                    <div className="stat-icon" style={{ background: '#fef3c7', color: '#d97706' }}>
                      <Calendar size={18} />
                    </div>
                  </div>
                  <strong>{allAppointments.length}</strong>
                  <small style={{ color: 'var(--muted)', fontSize: '11px', display: 'block', marginTop: '6px' }}>
                    OPD visits scheduled
                  </small>
                </div>

                <div className="stat">
                  <div className="stat-top">
                    <span>COLLECTED REVENUE</span>
                    <div className="stat-icon" style={{ background: '#f3e8ff', color: '#7c3aed' }}>
                      <IndianRupee size={18} />
                    </div>
                  </div>
                  <strong style={{ color: '#7c3aed' }}>
                    ₹
                    {settlementInvoices
                      .filter((i) => i.paymentStatus === 'Paid')
                      .reduce((sum, i) => sum + i.total, 0)
                      .toLocaleString('en-IN')}
                  </strong>
                  <small style={{ color: 'var(--muted)', fontSize: '11px', display: 'block', marginTop: '6px' }}>
                    UPI QR + Razorpay settlements
                  </small>
                </div>
              </div>

              {/* Quick Navigation Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '24px' }}>
                <div
                  className="stat"
                  style={{ cursor: 'pointer' }}
                  onClick={() => setActiveModule('records')}
                >
                  <FileText size={24} style={{ color: '#0284c7', marginBottom: '8px' }} />
                  <h3 style={{ margin: 0, fontSize: '15px' }}>Clinical Patient Records</h3>
                  <p style={{ margin: '4px 0 10px', fontSize: '12px', color: 'var(--muted)' }}>
                    Export records to Excel &amp; PDF with diagnosis &amp; history.
                  </p>
                  <span style={{ color: '#0284c7', fontWeight: 800, fontSize: '12px' }}>Open Module →</span>
                </div>

                <div
                  className="stat"
                  style={{ cursor: 'pointer' }}
                  onClick={() => setActiveModule('billing')}
                >
                  <ReceiptText size={24} style={{ color: 'var(--green)', marginBottom: '8px' }} />
                  <h3 style={{ margin: 0, fontSize: '15px' }}>Invoices &amp; Razorpay</h3>
                  <p style={{ margin: '4px 0 10px', fontSize: '12px', color: 'var(--muted)' }}>
                    UPI QR Code payments ({UPI_ID}) &amp; settlements.
                  </p>
                  <span style={{ color: 'var(--green)', fontWeight: 800, fontSize: '12px' }}>Open Module →</span>
                </div>

                <div
                  className="stat"
                  style={{ cursor: 'pointer' }}
                  onClick={() => setActiveModule('messages')}
                >
                  <MessageSquare size={24} style={{ color: '#7c3aed', marginBottom: '8px' }} />
                  <h3 style={{ margin: 0, fontSize: '15px' }}>Inquiries &amp; Messages</h3>
                  <p style={{ margin: '4px 0 10px', fontSize: '12px', color: 'var(--muted)' }}>
                    Public portal contact forms, replies, and staff assignment.
                  </p>
                  <span style={{ color: '#7c3aed', fontWeight: 800, fontSize: '12px' }}>Open Module →</span>
                </div>
              </div>
            </>
          )}

          {/* ========================================================
              MODULE 2: PATIENT MANAGEMENT
          ======================================================== */}
          {activeModule === 'patients' && (
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h2>Patient Registry &amp; Admission Management</h2>
                  <p>Manage OPD registered patients, demographics, phone numbers, and emergency files.</p>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    className="secondary"
                    onClick={() =>
                      exportToExcel({
                        title: 'MediCare Patient Registry',
                        filename: 'patient_registry',
                        headers: ['Patient ID', 'Name', 'Phone', 'Gender', 'Blood Group', 'Address'],
                        rows: (patientsList.length ? patientsList : clinicalRecords).map((p) => [
                          p.id || p.patId,
                          p.name || p.patName,
                          p.phone || '+91 98765 12345',
                          p.gender || 'Male',
                          p.blood_group || 'O+',
                          p.address || 'Chennai, India',
                        ]),
                      })
                    }
                  >
                    <Download size={14} /> Export Excel
                  </button>
                  <Link to="/patients" className="primary link-btn">
                    <Plus size={14} /> Register New Patient
                  </Link>
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Patient ID</th>
                      <th>Patient Name</th>
                      <th>Phone</th>
                      <th>Gender</th>
                      <th>Blood Group</th>
                      <th>Address</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(patientsList.length > 0 ? patientsList : [
                      { id: 'pat_001', name: 'Rahul Sharma', phone: '+91 98765 12345', gender: 'Male', blood_group: 'O+', address: 'Anna Nagar, Chennai' },
                      { id: 'pat_002', name: 'Meera Nambiar', phone: '+91 98765 88990', gender: 'Female', blood_group: 'B+', address: 'T Nagar, Chennai' },
                      { id: 'pat_003', name: 'Karthik Raja', phone: '+91 98765 44332', gender: 'Male', blood_group: 'A+', address: 'Adyar, Chennai' },
                    ]).map((p) => (
                      <tr key={p.id}>
                        <td className="mono" style={{ color: 'var(--green)', fontWeight: 700 }}>
                          {p.id.slice(0, 8).toUpperCase()}
                        </td>
                        <td>
                          <b>{p.name}</b>
                        </td>
                        <td>{p.phone}</td>
                        <td>{p.gender || 'Male'}</td>
                        <td>
                          <b>{p.blood_group || 'O+'}</b>
                        </td>
                        <td>{p.address || 'Chennai, India'}</td>
                        <td>
                          <div className="actions">
                            <button
                              className="icon-btn"
                              title="Delete Patient"
                              onClick={() => {
                                if (confirm('Are you sure you want to delete this patient record?')) {
                                  dispatch(deletePatient(p.id));
                                }
                              }}
                            >
                              <Trash2 size={15} style={{ color: '#dc2626' }} />
                            </button>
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
              MODULE 3: DOCTOR USERNAME & PASSWORD MANAGEMENT
          ======================================================== */}
          {activeModule === 'doctor-accounts' && (
            <div className="panel">
              <div className="panel-head">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h2>Doctor Username &amp; Password Management</h2>
                    <span className="status paid" style={{ fontSize: '10px' }}>
                      {usersList.filter((u) => u.role === 'doctor').length} Registered Doctors
                    </span>
                  </div>
                  <p>Create doctor login accounts, set unique usernames, create &amp; reset passwords, and toggle active status.</p>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="primary" onClick={() => setShowCreateDoctorModal(true)}>
                    <UserPlus size={15} /> Create Doctor Account
                  </button>
                </div>
              </div>

              {/* Search Bar */}
              <div style={{ display: 'flex', gap: '12px', marginBottom: '18px', alignItems: 'center' }}>
                <div style={{ position: 'relative', flex: 1, maxWidth: '420px' }}>
                  <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
                  <input
                    type="text"
                    placeholder="Search doctors by name, username, or specialization..."
                    value={doctorSearch}
                    onChange={(e) => setDoctorSearch(e.target.value)}
                    style={{ paddingLeft: '36px', width: '100%', borderRadius: '8px' }}
                  />
                </div>
                {doctorSearch && (
                  <button className="secondary btn-sm" onClick={() => setDoctorSearch('')}>
                    Clear
                  </button>
                )}
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th style={{ width: '60px' }}>S.No</th>
                      <th>Doctor Name</th>
                      <th>Login Username</th>
                      <th>Official Email</th>
                      <th>Specialization</th>
                      <th>Account Status</th>
                      <th style={{ textAlign: 'center' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usersList
                      .filter((u) => u.role === 'doctor')
                      .filter(
                        (u) =>
                          !doctorSearch ||
                          u.name.toLowerCase().includes(doctorSearch.toLowerCase()) ||
                          (u.username && u.username.toLowerCase().includes(doctorSearch.toLowerCase())) ||
                          (u.specialization && u.specialization.toLowerCase().includes(doctorSearch.toLowerCase()))
                      )
                      .map((doc, idx) => (
                        <tr key={doc.id}>
                          <td><b>{idx + 1}</b></td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <div
                                style={{
                                  width: '32px',
                                  height: '32px',
                                  borderRadius: '50%',
                                  background: '#e0f2fe',
                                  color: '#0284c7',
                                  display: 'grid',
                                  placeItems: 'center',
                                  fontWeight: 800,
                                  fontSize: '12px',
                                }}
                              >
                                {doc.name.replace('Dr. ', '').charAt(0) || 'D'}
                              </div>
                              <div>
                                <b>{doc.name}</b>
                                <small style={{ display: 'block', color: 'var(--muted)', fontSize: '11px' }}>
                                  {doc.phone || '+91 98765 23456'}
                                </small>
                              </div>
                            </div>
                          </td>
                          <td>
                            <code
                              style={{
                                background: '#f1f5f9',
                                color: '#0f172a',
                                padding: '3px 8px',
                                borderRadius: '6px',
                                fontWeight: 700,
                                fontSize: '12px',
                                border: '1px solid #e2e8f0',
                              }}
                            >
                              {doc.username || doc.email.split('@')[0]}
                            </code>
                          </td>
                          <td>{doc.email}</td>
                          <td>
                            <span style={{ color: '#0284c7', fontWeight: 600, fontSize: '12px' }}>
                              {doc.specialization || 'Clinical Specialist'}
                            </span>
                          </td>
                          <td>
                            <button
                              type="button"
                              onClick={() => handleToggleUserStatus(doc)}
                              style={{
                                border: 'none',
                                background: 'transparent',
                                cursor: 'pointer',
                                padding: 0,
                              }}
                              title="Click to toggle status"
                            >
                              <span className={`status ${doc.status === 'active' ? 'paid' : 'failed'}`}>
                                {doc.status === 'active' ? '● Active' : '○ Inactive'}
                              </span>
                            </button>
                          </td>
                          <td>
                            <div className="actions" style={{ justifyContent: 'center' }}>
                              <button
                                className="secondary btn-sm"
                                title="Reset Doctor Password"
                                onClick={() => {
                                  setShowResetDoctorPwModal(doc);
                                  setResetDoctorPw('');
                                  setConfirmDoctorPw('');
                                }}
                                style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                              >
                                <Key size={13} style={{ color: '#d97706' }} /> Reset Password
                              </button>

                              <button
                                className="icon-btn"
                                title="Edit Doctor Details"
                                onClick={() => setShowEditDoctorModal({ ...doc })}
                              >
                                <Edit size={14} style={{ color: 'var(--green)' }} />
                              </button>

                              <button
                                className="icon-btn danger"
                                title="Delete Doctor Account"
                                onClick={() => handleDeleteUserAccount(doc)}
                              >
                                <Trash2 size={14} style={{ color: '#dc2626' }} />
                              </button>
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
              MODULE 4: ADMIN & DOCTOR USER ROLE MANAGEMENT
          ======================================================== */}
          {activeModule === 'role-management' && (
            <div className="panel">
              <div className="panel-head">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h2>Admin &amp; Doctor Role Management</h2>
                    <span className="status paid" style={{ fontSize: '10px' }}>
                      {usersList.length} Total Accounts
                    </span>
                  </div>
                  <p>
                    Switch user roles between Admin and Doctor, assign roles upon account creation, and audit role permissions.
                  </p>
                </div>
                <button className="primary" onClick={() => setShowCreateDoctorModal(true)}>
                  <Plus size={14} /> Create New Account
                </button>
              </div>

              {/* Filters */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  marginBottom: '18px',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    className={`btn-sm ${roleFilter === 'all' ? 'primary' : 'secondary'}`}
                    onClick={() => setRoleFilter('all')}
                  >
                    All Users ({usersList.length})
                  </button>
                  <button
                    className={`btn-sm ${roleFilter === 'doctor' ? 'primary' : 'secondary'}`}
                    onClick={() => setRoleFilter('doctor')}
                  >
                    Doctors ({usersList.filter((u) => u.role === 'doctor').length})
                  </button>
                  <button
                    className={`btn-sm ${roleFilter === 'admin' ? 'primary' : 'secondary'}`}
                    onClick={() => setRoleFilter('admin')}
                  >
                    Admins ({usersList.filter((u) => u.role === 'admin').length})
                  </button>
                  <button
                    className={`btn-sm ${roleFilter === 'patient' ? 'primary' : 'secondary'}`}
                    onClick={() => setRoleFilter('patient')}
                  >
                    Patients ({usersList.filter((u) => u.role === 'patient').length})
                  </button>
                </div>

                <div style={{ position: 'relative', width: '280px' }}>
                  <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
                  <input
                    type="text"
                    placeholder="Search by name or username..."
                    value={roleSearch}
                    onChange={(e) => setRoleSearch(e.target.value)}
                    style={{ paddingLeft: '36px', width: '100%', borderRadius: '8px' }}
                  />
                </div>
              </div>

              {/* User Management Table */}
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th style={{ width: '60px' }}>S.No</th>
                      <th>Name</th>
                      <th>Username</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usersList
                      .filter((u) => roleFilter === 'all' || u.role === roleFilter)
                      .filter(
                        (u) =>
                          !roleSearch ||
                          u.name.toLowerCase().includes(roleSearch.toLowerCase()) ||
                          (u.username && u.username.toLowerCase().includes(roleSearch.toLowerCase()))
                      )
                      .map((u, idx) => (
                        <tr key={u.id}>
                          <td><b>{idx + 1}</b></td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <div
                                style={{
                                  width: '32px',
                                  height: '32px',
                                  borderRadius: '50%',
                                  background: u.role === 'admin' ? '#f3e8ff' : u.role === 'doctor' ? '#e0f2fe' : '#e8f5f2',
                                  color: u.role === 'admin' ? '#7c3aed' : u.role === 'doctor' ? '#0284c7' : '#126D5A',
                                  display: 'grid',
                                  placeItems: 'center',
                                  fontWeight: 800,
                                  fontSize: '12px',
                                }}
                              >
                                {u.name.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <b>{u.name}</b>
                                <small style={{ display: 'block', color: 'var(--muted)', fontSize: '11px' }}>
                                  {u.email}
                                </small>
                              </div>
                            </div>
                          </td>
                          <td>
                            <code
                              style={{
                                background: '#f1f5f9',
                                color: '#0f172a',
                                padding: '3px 8px',
                                borderRadius: '6px',
                                fontWeight: 700,
                                fontSize: '12px',
                                border: '1px solid #e2e8f0',
                              }}
                            >
                              {u.username || u.email.split('@')[0]}
                            </code>
                          </td>
                          <td>
                            <span
                              style={{
                                display: 'inline-block',
                                padding: '3px 10px',
                                borderRadius: '12px',
                                fontSize: '11px',
                                fontWeight: 800,
                                textTransform: 'capitalize',
                                background: u.role === 'admin' ? '#f3e8ff' : u.role === 'doctor' ? '#e0f2fe' : '#e8f5f2',
                                color: u.role === 'admin' ? '#7c3aed' : u.role === 'doctor' ? '#0284c7' : '#126D5A',
                              }}
                            >
                              {u.role}
                            </span>
                          </td>
                          <td>
                            <button
                              type="button"
                              onClick={() => handleToggleUserStatus(u)}
                              style={{
                                border: 'none',
                                background: 'transparent',
                                cursor: 'pointer',
                                padding: 0,
                              }}
                              title="Click to toggle status"
                            >
                              <span className={`status ${u.status === 'active' ? 'paid' : 'failed'}`}>
                                {u.status === 'active' ? 'Active' : 'Inactive'}
                              </span>
                            </button>
                          </td>
                          <td>
                            <div className="actions">
                              <button
                                className="primary btn-sm"
                                onClick={() => {
                                  setShowRoleModal(u);
                                  setSelectedNewRole(u.role === 'admin' ? 'doctor' : 'admin');
                                  setRoleConfirmed(false);
                                }}
                                style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                              >
                                <ArrowRightLeft size={13} /> Change Role
                              </button>

                              <button
                                className="secondary btn-sm"
                                onClick={() => setShowEditDoctorModal({ ...u })}
                              >
                                Edit
                              </button>

                              <button
                                className="icon-btn danger"
                                title="Delete User Account"
                                onClick={() => handleDeleteUserAccount(u)}
                              >
                                <Trash2 size={14} style={{ color: '#dc2626' }} />
                              </button>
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
              MODULE 5: DOCTOR PROFILES & SCHEDULE
          ======================================================== */}
          {activeModule === 'doctors' && (
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h2>Doctor Management &amp; Credential Verification</h2>
                  <p>Add doctors, configure specializations, consultation fees, and schedule availability.</p>
                </div>
                <button className="primary" onClick={() => setShowDoctorModal(true)}>
                  <Plus size={14} /> Add Doctor Profile
                </button>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Doctor ID</th>
                      <th>Doctor Name</th>
                      <th>Department</th>
                      <th>Specialization</th>
                      <th>Fee</th>
                      <th>Phone</th>
                      <th>Account Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {doctorsList.map((doc) => (
                      <tr key={doc.id}>
                        <td className="mono" style={{ color: '#0284c7', fontWeight: 700 }}>
                          {doc.id}
                        </td>
                        <td>
                          <b>{doc.name}</b>
                          <small className="sub-id">{doc.email}</small>
                        </td>
                        <td>{doc.department}</td>
                        <td>{doc.specialization}</td>
                        <td>
                          <b>₹{doc.fee}</b>
                        </td>
                        <td>{doc.phone}</td>
                        <td>
                          <span className="status paid">{doc.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ========================================================
              MODULE 4: STAFF MANAGEMENT
          ======================================================== */}
          {activeModule === 'staff' && (
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h2>Staff Accounts &amp; Permissions</h2>
                  <p>Receptionists, billing officers, and clinical nursing personnel.</p>
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Staff ID</th>
                      <th>Staff Member</th>
                      <th>Role &amp; Responsibility</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {staffList.map((s) => (
                      <tr key={s.id}>
                        <td className="mono" style={{ color: '#7c3aed', fontWeight: 700 }}>
                          {s.id}
                        </td>
                        <td>
                          <b>{s.name}</b>
                        </td>
                        <td>
                          <span style={{ fontWeight: 700, color: 'var(--green)' }}>{s.role}</span>
                        </td>
                        <td>{s.email}</td>
                        <td>{s.phone}</td>
                        <td>
                          <span className="status paid">{s.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ========================================================
              MODULE 5: APPOINTMENTS
          ======================================================== */}
          {activeModule === 'appointments' && (
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h2>Hospital Appointment Management</h2>
                  <p>Approve, assign, reschedule, or cancel patient appointments.</p>
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Apt ID</th>
                      <th>Patient</th>
                      <th>Doctor</th>
                      <th>Department</th>
                      <th>Date &amp; Time</th>
                      <th>Fee</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allAppointments.map((a) => (
                      <tr key={a.id}>
                        <td className="mono" style={{ color: '#0284c7', fontWeight: 700 }}>
                          {a.id}
                        </td>
                        <td>
                          <b>{a.patient}</b>
                        </td>
                        <td>{a.doctor}</td>
                        <td>{a.dept}</td>
                        <td>
                          {a.date} ({a.time})
                        </td>
                        <td>
                          <b>₹{a.fee}</b>
                        </td>
                        <td>
                          <span className={`status ${a.status === 'Completed' || a.status === 'Confirmed' ? 'paid' : 'failed'}`}>
                            {a.status}
                          </span>
                        </td>
                        <td>
                          <button
                            className="secondary btn-sm"
                            onClick={() =>
                              exportToPdf({
                                title: 'Hospital OPD Appointment Slip',
                                subtitle: `Appointment #${a.id} Confirmation`,
                                headers: ['Field', 'Value'],
                                rows: [
                                  ['Appointment ID', a.id],
                                  ['Patient', a.patient],
                                  ['Doctor', a.doctor],
                                  ['Department', a.dept],
                                  ['Date & Time', `${a.date} at ${a.time}`],
                                  ['Fee', `₹${a.fee}`],
                                  ['Status', a.status],
                                ],
                              })
                            }
                          >
                            <Download size={13} /> Slip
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
              MODULE 6: CLINICAL PATIENT RECORDS (With Excel/PDF)
          ======================================================== */}
          {activeModule === 'records' && (
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h2>1. Clinical Patient Records Management</h2>
                  <p>View confidential medical history, diagnosis, prescriptions, and export to Excel/PDF.</p>
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    className="secondary"
                    onClick={() =>
                      exportToExcel({
                        title: 'Clinical Patient Records Report',
                        filename: 'clinical_patient_records',
                        headers: ['S.No', 'Patient ID', 'Patient Name', 'Doctor Name', 'Department', 'Diagnosis', 'Consultation Date', 'Record Status'],
                        rows: clinicalRecords.map((r) => [r.sNo, r.patId, r.patName, r.docName, r.dept, r.diagnosis, r.date, r.status]),
                      })
                    }
                  >
                    <Download size={14} /> Download Excel
                  </button>

                  <button
                    className="primary"
                    onClick={() =>
                      exportToPdf({
                        title: 'Clinical Patient Records Report',
                        subtitle: 'Comprehensive Medical Records & Diagnoses List',
                        headers: ['S.No', 'Patient ID', 'Patient Name', 'Doctor Name', 'Department', 'Diagnosis', 'Date', 'Status'],
                        rows: clinicalRecords.map((r) => [r.sNo, r.patId, r.patName, r.docName, r.dept, r.diagnosis, r.date, r.status]),
                      })
                    }
                  >
                    <Download size={14} /> Download PDF
                  </button>
                </div>
              </div>

              <div className="toolbar">
                <div className="search">
                  <Search size={16} />
                  <input
                    placeholder="Search by patient name, patient ID, diagnosis, or doctor…"
                    value={recordSearch}
                    onChange={(e) => setRecordSearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>S.No</th>
                      <th>Patient ID</th>
                      <th>Patient Name</th>
                      <th>Doctor Name</th>
                      <th>Department</th>
                      <th>Diagnosis</th>
                      <th>Consultation Date</th>
                      <th>Record Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clinicalRecords
                      .filter(
                        (r) =>
                          r.patName.toLowerCase().includes(recordSearch.toLowerCase()) ||
                          r.patId.toLowerCase().includes(recordSearch.toLowerCase()) ||
                          r.diagnosis.toLowerCase().includes(recordSearch.toLowerCase()) ||
                          r.docName.toLowerCase().includes(recordSearch.toLowerCase())
                      )
                      .map((r) => (
                        <tr key={r.sNo}>
                          <td>{r.sNo}</td>
                          <td className="mono" style={{ color: 'var(--green)', fontWeight: 700 }}>
                            {r.patId}
                          </td>
                          <td>
                            <b>{r.patName}</b>
                          </td>
                          <td>{r.docName}</td>
                          <td>{r.dept}</td>
                          <td>
                            <span style={{ color: 'var(--green)', fontWeight: 700 }}>{r.diagnosis}</span>
                          </td>
                          <td>{r.date}</td>
                          <td>
                            <span className="status paid">{r.status}</span>
                          </td>
                          <td>
                            <div className="actions">
                              <button
                                className="icon-btn"
                                title="Download Clinical Sheet"
                                onClick={() =>
                                  exportToPdf({
                                    title: `Clinical Patient Medical Record - ${r.patName}`,
                                    subtitle: `Patient ID: ${r.patId} · Primary Care: ${r.docName}`,
                                    headers: ['Field', 'Clinical Details'],
                                    rows: [
                                      ['Patient Name', r.patName],
                                      ['Patient ID', r.patId],
                                      ['Attending Doctor', r.docName],
                                      ['Department', r.dept],
                                      ['Confirmed Diagnosis', r.diagnosis],
                                      ['Consultation Date', r.date],
                                      ['Record Status', r.status],
                                    ],
                                  })
                                }
                              >
                                <Download size={14} />
                              </button>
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
              MODULE 7: INVOICES & RAZORPAY SETTLEMENTS
          ======================================================== */}
          {activeModule === 'billing' && (
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h2>2. Invoices &amp; Razorpay Settlements</h2>
                  <p>Itemized invoices, UPI QR Code collections ({UPI_ID}), cash counter receipts, and gateway settlements.</p>
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    className="secondary"
                    onClick={() =>
                      exportToExcel({
                        title: 'Hospital Invoices & Razorpay Settlements Report',
                        filename: 'invoices_and_settlements',
                        headers: ['Invoice ID', 'Patient Name', 'Invoice Date', 'Base Amount', 'Tax / GST', 'Total Amount', 'Payment Method', 'Transaction ID', 'Payment Status', 'Settlement Status'],
                        rows: settlementInvoices.map((i) => [
                          i.id,
                          i.patient,
                          i.date,
                          `₹${i.base}`,
                          `₹${i.tax}`,
                          `₹${i.total}`,
                          i.method,
                          i.txnId,
                          i.paymentStatus,
                          i.settlementStatus,
                        ]),
                      })
                    }
                  >
                    <Download size={14} /> Download Excel
                  </button>

                  <button
                    className="primary"
                    onClick={() =>
                      exportToPdf({
                        title: 'Invoices & Razorpay Settlements Report',
                        subtitle: 'Consolidated Transaction Summary & Verified Settlements',
                        headers: ['Invoice ID', 'Patient', 'Date', 'Base', 'Tax', 'Total (INR)', 'Method', 'Txn Ref', 'Status', 'Settlement'],
                        rows: settlementInvoices.map((i) => [
                          i.id,
                          i.patient,
                          i.date,
                          `₹${i.base}`,
                          `₹${i.tax}`,
                          `₹${i.total}`,
                          i.method,
                          i.txnId,
                          i.paymentStatus,
                          i.settlementStatus,
                        ]),
                      })
                    }
                  >
                    <Download size={14} /> Download PDF
                  </button>

                  <button className="primary" onClick={() => setShowInvoiceModal(true)}>
                    <Plus size={14} /> Create Invoice
                  </button>
                </div>
              </div>

              <div className="toolbar">
                <div className="search">
                  <Search size={16} />
                  <input
                    placeholder="Search by invoice ID, patient name, method, or txn reference…"
                    value={invoiceSearch}
                    onChange={(e) => setInvoiceSearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Invoice ID</th>
                      <th>Patient Name</th>
                      <th>Invoice Date</th>
                      <th>Base (₹)</th>
                      <th>Tax (₹)</th>
                      <th>Total Amount</th>
                      <th>Payment Method</th>
                      <th>Transaction ID</th>
                      <th>Payment Status</th>
                      <th>Settlement Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {settlementInvoices
                      .filter(
                        (i) =>
                          i.id.toLowerCase().includes(invoiceSearch.toLowerCase()) ||
                          i.patient.toLowerCase().includes(invoiceSearch.toLowerCase()) ||
                          i.method.toLowerCase().includes(invoiceSearch.toLowerCase())
                      )
                      .map((inv) => (
                        <tr key={inv.id}>
                          <td className="mono" style={{ color: 'var(--green)', fontWeight: 700 }}>
                            {inv.id}
                          </td>
                          <td>
                            <b>{inv.patient}</b>
                          </td>
                          <td>{inv.date}</td>
                          <td>₹{inv.base}</td>
                          <td>₹{inv.tax}</td>
                          <td>
                            <b>₹{inv.total.toFixed(2)}</b>
                          </td>
                          <td>
                            <span style={{ fontWeight: 600, color: '#0284c7' }}>{inv.method}</span>
                          </td>
                          <td className="mono" style={{ fontSize: '11px' }}>
                            {inv.txnId}
                          </td>
                          <td>
                            <span className={`status ${inv.paymentStatus === 'Paid' ? 'paid' : 'pending'}`}>
                              {inv.paymentStatus}
                            </span>
                          </td>
                          <td>
                            <span
                              className={`status ${
                                inv.settlementStatus === 'Settled' ? 'paid' : 'pending'
                              }`}
                            >
                              {inv.settlementStatus}
                            </span>
                          </td>
                          <td>
                            <div className="actions">
                              {inv.paymentStatus === 'Pending' ? (
                                <button
                                  className="qr-pay-btn"
                                  onClick={() => setQrModalBill(inv)}
                                  title="Pay with UPI QR"
                                >
                                  <QrCode size={13} /> Pay QR
                                </button>
                              ) : (
                                <button
                                  className="icon-btn"
                                  title="Download Invoice PDF"
                                  onClick={() =>
                                    exportToPdf({
                                      title: 'Hospital Invoice & Settlement Receipt',
                                      subtitle: `Invoice #${inv.id} · Verified Settlement Receipt`,
                                      headers: ['Particulars', 'Details'],
                                      rows: [
                                        ['Invoice ID', inv.id],
                                        ['Patient Name', inv.patient],
                                        ['Billing Date', inv.date],
                                        ['Base Consultation Amount', `₹${inv.base}`],
                                        ['Tax / GST', `₹${inv.tax}`],
                                        ['Total Invoice Amount', `₹${inv.total}`],
                                        ['Payment Method', inv.method],
                                        ['Transaction ID / UTR', inv.txnId],
                                        ['Payment Status', inv.paymentStatus],
                                        ['Settlement Status', inv.settlementStatus],
                                      ],
                                    })
                                  }
                                >
                                  <Download size={14} />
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
              MODULE 8: PATIENT INQUIRIES & MESSAGES
          ======================================================== */}
          {activeModule === 'messages' && (
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h2>3. Patient Inquiries &amp; Messages</h2>
                  <p>Inquiries received through the public contact form with email reply and resolution workflow.</p>
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    className="secondary"
                    onClick={() =>
                      exportToExcel({
                        title: 'Patient Inquiries & Messages Report',
                        filename: 'patient_inquiries',
                        headers: ['Inquiry ID', 'Patient Name', 'Email', 'Phone', 'Subject', 'Message', 'Submitted Date', 'Assigned Staff', 'Priority', 'Status'],
                        rows: messagesList.map((m) => [
                          m.id,
                          m.name,
                          m.email,
                          m.phone || 'N/A',
                          m.subject || 'Inquiry',
                          m.message,
                          m.created_at?.slice(0, 10),
                          'Priya Sundaram',
                          'Normal',
                          m.status || 'New',
                        ]),
                      })
                    }
                  >
                    <Download size={14} /> Download Excel
                  </button>

                  <button
                    className="primary"
                    onClick={() =>
                      exportToPdf({
                        title: 'Patient Inquiries & Communications Report',
                        subtitle: 'Public Portal Contact Submissions & Resolutions',
                        headers: ['ID', 'Sender', 'Email', 'Subject', 'Date', 'Status'],
                        rows: messagesList.map((m) => [
                          m.id.slice(0, 8),
                          m.name,
                          m.email,
                          m.subject || 'Inquiry',
                          m.created_at?.slice(0, 10),
                          m.status?.toUpperCase() || 'NEW',
                        ]),
                      })
                    }
                  >
                    <Download size={14} /> Download PDF
                  </button>
                </div>
              </div>

              <div className="toolbar">
                <div className="search">
                  <Search size={16} />
                  <input
                    placeholder="Search inquiries by patient name, email, or keywords…"
                    value={inquirySearch}
                    onChange={(e) => setInquirySearch(e.target.value)}
                  />
                </div>
              </div>

              {messagesLoading ? (
                <div className="empty">Loading inquiries…</div>
              ) : messagesList.length === 0 ? (
                <div className="empty">No inquiries in inbox.</div>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Inquiry ID</th>
                        <th>Patient Name</th>
                        <th>Subject</th>
                        <th>Message Preview</th>
                        <th>Submitted Date</th>
                        <th>Assigned Staff</th>
                        <th>Priority</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {messagesList
                        .filter(
                          (m) =>
                            (m.name || '').toLowerCase().includes(inquirySearch.toLowerCase()) ||
                            (m.email || '').toLowerCase().includes(inquirySearch.toLowerCase()) ||
                            (m.subject || '').toLowerCase().includes(inquirySearch.toLowerCase())
                        )
                        .map((msg) => (
                          <tr key={msg.id}>
                            <td className="mono" style={{ color: '#7c3aed', fontWeight: 700 }}>
                              {msg.id.slice(0, 8).toUpperCase()}
                            </td>
                            <td>
                              <b>{msg.name}</b>
                              <small className="sub-id">{msg.email}</small>
                            </td>
                            <td>
                              <b>{msg.subject || 'General Inquiry'}</b>
                            </td>
                            <td style={{ maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {msg.message}
                            </td>
                            <td>{msg.created_at?.slice(0, 10)}</td>
                            <td>Priya Sundaram</td>
                            <td>
                              <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--green)' }}>NORMAL</span>
                            </td>
                            <td>
                              <span
                                className={`status ${
                                  msg.status === 'Resolved' || msg.status === 'Replied' ? 'paid' : 'pending'
                                }`}
                              >
                                {msg.status || 'New'}
                              </span>
                            </td>
                            <td>
                              <div className="actions">
                                <button
                                  className="primary btn-sm"
                                  onClick={() => setShowReplyModal(msg)}
                                  title="Reply to Patient"
                                >
                                  <Send size={13} /> Reply
                                </button>
                                {msg.status !== 'Resolved' && (
                                  <button
                                    className="secondary btn-sm"
                                    onClick={() => resolveInquiry(msg.id)}
                                    title="Mark Resolved"
                                  >
                                    <Check size={13} /> Resolve
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ========================================================
              MODULE 9: DEPARTMENTS
          ======================================================== */}
          {activeModule === 'departments' && (
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h2>Clinical Departments &amp; Units</h2>
                  <p>Manage medical departments, department heads, and room capacities.</p>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '16px' }}>
                {departments.map((d) => (
                  <div
                    key={d.id}
                    style={{
                      border: '1px solid var(--line)',
                      borderRadius: '16px',
                      padding: '20px',
                      background: '#fcfefd',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="mono" style={{ color: '#0284c7', fontWeight: 700 }}>
                        {d.id}
                      </span>
                      <Building2 size={20} style={{ color: 'var(--green)' }} />
                    </div>
                    <h3 style={{ margin: '8px 0 2px', fontSize: '18px' }}>{d.name}</h3>
                    <small style={{ color: 'var(--muted)' }}>Head: {d.head}</small>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '16px' }}>
                      <div style={{ background: '#f8fafc', padding: '10px', borderRadius: '8px' }}>
                        <small style={{ color: 'var(--muted)' }}>DOCTORS</small>
                        <b style={{ display: 'block', fontSize: '16px' }}>{d.doctors}</b>
                      </div>
                      <div style={{ background: '#f8fafc', padding: '10px', borderRadius: '8px' }}>
                        <small style={{ color: 'var(--muted)' }}>ACTIVE CASES</small>
                        <b style={{ display: 'block', fontSize: '16px', color: 'var(--green)' }}>{d.activePatients}</b>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ========================================================
              MODULE 12: REPORTS & ANALYTICS (EXCEL & PDF)
          ======================================================== */}
          {activeModule === 'reports' && (
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h2>4. Hospital Reports &amp; Comprehensive Analytics</h2>
                  <p>1-Click instant downloadable Excel (.xlsx) and PDF reports with hospital branding.</p>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
                {/* Report 1 */}
                <div style={{ border: '1.5px solid var(--line)', borderRadius: '16px', padding: '20px', background: 'white' }}>
                  <FileText size={28} style={{ color: '#0284c7', marginBottom: '8px' }} />
                  <h3 style={{ margin: 0, fontSize: '16px' }}>Clinical Patient Records Report</h3>
                  <p style={{ fontSize: '12px', color: 'var(--muted)', margin: '6px 0 16px' }}>
                    Complete patient census, attending physicians, confirmed diagnoses, and treatment statuses.
                  </p>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      className="secondary btn-sm"
                      onClick={() =>
                        exportToExcel({
                          title: 'Clinical Patient Records Master Report',
                          filename: 'clinical_records_report',
                          headers: ['S.No', 'Patient ID', 'Patient Name', 'Doctor', 'Department', 'Diagnosis', 'Date', 'Status'],
                          rows: clinicalRecords.map((r) => [r.sNo, r.patId, r.patName, r.docName, r.dept, r.diagnosis, r.date, r.status]),
                        })
                      }
                    >
                      <Download size={13} /> Excel (.csv)
                    </button>
                    <button
                      className="primary btn-sm"
                      onClick={() =>
                        exportToPdf({
                          title: 'Clinical Patient Records Master Report',
                          subtitle: 'Official Hospital Medical Census Export',
                          headers: ['S.No', 'Patient ID', 'Name', 'Doctor', 'Dept', 'Diagnosis', 'Date', 'Status'],
                          rows: clinicalRecords.map((r) => [r.sNo, r.patId, r.patName, r.docName, r.dept, r.diagnosis, r.date, r.status]),
                        })
                      }
                    >
                      <Download size={13} /> PDF Report
                    </button>
                  </div>
                </div>

                {/* Report 2 */}
                <div style={{ border: '1.5px solid var(--line)', borderRadius: '16px', padding: '20px', background: 'white' }}>
                  <ReceiptText size={28} style={{ color: 'var(--green)', marginBottom: '8px' }} />
                  <h3 style={{ margin: 0, fontSize: '16px' }}>Invoices &amp; Razorpay Settlements</h3>
                  <p style={{ fontSize: '12px', color: 'var(--muted)', margin: '6px 0 16px' }}>
                    Total billed amounts, itemized tax/GST, UPI QR transactions, and settled payout receipts.
                  </p>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      className="secondary btn-sm"
                      onClick={() =>
                        exportToExcel({
                          title: 'Invoices and Razorpay Settlements Report',
                          filename: 'invoices_and_settlements',
                          headers: ['Invoice ID', 'Patient', 'Date', 'Base', 'Tax', 'Total', 'Method', 'Txn Ref', 'Status', 'Settlement'],
                          rows: settlementInvoices.map((i) => [i.id, i.patient, i.date, i.base, i.tax, i.total, i.method, i.txnId, i.paymentStatus, i.settlementStatus]),
                        })
                      }
                    >
                      <Download size={13} /> Excel (.csv)
                    </button>
                    <button
                      className="primary btn-sm"
                      onClick={() =>
                        exportToPdf({
                          title: 'Invoices and Razorpay Settlements Report',
                          subtitle: 'Verified Hospital Settlement & Revenue Audit',
                          headers: ['Invoice ID', 'Patient', 'Date', 'Base', 'Tax', 'Total (INR)', 'Method', 'Txn Ref', 'Payment', 'Settlement'],
                          rows: settlementInvoices.map((i) => [i.id, i.patient, i.date, `₹${i.base}`, `₹${i.tax}`, `₹${i.total}`, i.method, i.txnId, i.paymentStatus, i.settlementStatus]),
                        })
                      }
                    >
                      <Download size={13} /> PDF Report
                    </button>
                  </div>
                </div>

                {/* Report 3 */}
                <div style={{ border: '1.5px solid var(--line)', borderRadius: '16px', padding: '20px', background: 'white' }}>
                  <MessageSquare size={28} style={{ color: '#7c3aed', marginBottom: '8px' }} />
                  <h3 style={{ margin: 0, fontSize: '16px' }}>Patient Inquiries &amp; Messages</h3>
                  <p style={{ fontSize: '12px', color: 'var(--muted)', margin: '6px 0 16px' }}>
                    Public contact form submissions, assigned staff handlers, resolution turnaround, and replies.
                  </p>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      className="secondary btn-sm"
                      onClick={() =>
                        exportToExcel({
                          title: 'Patient Inquiries Audit Report',
                          filename: 'patient_inquiries_report',
                          headers: ['Inquiry ID', 'Patient Name', 'Email', 'Subject', 'Date', 'Status'],
                          rows: messagesList.map((m) => [m.id, m.name, m.email, m.subject || 'Inquiry', m.created_at?.slice(0, 10), m.status || 'New']),
                        })
                      }
                    >
                      <Download size={13} /> Excel (.csv)
                    </button>
                    <button
                      className="primary btn-sm"
                      onClick={() =>
                        exportToPdf({
                          title: 'Patient Inquiries Audit Report',
                          subtitle: 'Public Inquiries Resolution Summary',
                          headers: ['Inquiry ID', 'Name', 'Email', 'Subject', 'Date', 'Status'],
                          rows: messagesList.map((m) => [m.id.slice(0, 8), m.name, m.email, m.subject || 'Inquiry', m.created_at?.slice(0, 10), m.status?.toUpperCase() || 'NEW']),
                        })
                      }
                    >
                      <Download size={13} /> PDF Report
                    </button>
                  </div>
                </div>

                {/* Report 4: Monthly & Yearly Summary */}
                <div style={{ border: '1.5px solid var(--line)', borderRadius: '16px', padding: '20px', background: 'white' }}>
                  <BarChart3 size={28} style={{ color: '#d97706', marginBottom: '8px' }} />
                  <h3 style={{ margin: 0, fontSize: '16px' }}>Monthly &amp; Yearly Executive Audit</h3>
                  <p style={{ fontSize: '12px', color: 'var(--muted)', margin: '6px 0 16px' }}>
                    Consolidated hospital performance, bed occupancy, doctor consultations, and annual growth.
                  </p>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      className="secondary btn-sm"
                      onClick={() =>
                        exportToExcel({
                          title: 'Annual Executive Hospital Audit 2026',
                          filename: 'annual_audit_2026',
                          headers: ['Month', 'Total Admissions', 'Consultations', 'Invoices Generated', 'Revenue (INR)', 'Audit Status'],
                          rows: [
                            ['October 2026', '64', '182', '180', '₹1,24,000', 'Audited'],
                            ['November 2026', '78', '210', '208', '₹1,48,500', 'Audited'],
                            ['December 2026 (YTD)', '12', '34', '32', '₹28,600', 'In Progress'],
                          ],
                        })
                      }
                    >
                      <Download size={13} /> Excel (.csv)
                    </button>
                    <button
                      className="primary btn-sm"
                      onClick={() =>
                        exportToPdf({
                          title: 'Annual Executive Hospital Performance Audit 2026',
                          subtitle: 'Executive Summary for Board of Medical Directors',
                          headers: ['Period', 'Admissions', 'Consultations', 'Invoices', 'Revenue (INR)', 'Status'],
                          rows: [
                            ['October 2026', '64', '182', '180', '₹1,24,000', 'Audited'],
                            ['November 2026', '78', '210', '208', '₹1,48,500', 'Audited'],
                            ['December 2026', '12', '34', '32', '₹28,600', 'In Progress'],
                          ],
                        })
                      }
                    >
                      <Download size={13} /> PDF Report
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================
              MODULE 13: AI CHAT ASSISTANT
          ======================================================== */}
          {activeModule === 'ai-chat' && (
            <AiChatPanel userRole="admin" userName={user.name} />
          )}

          {/* ========================================================
              MODULE 14: LIVE CHAT MONITOR & PERMISSIONS
          ======================================================== */}
          {activeModule === 'live-chat' && (
            <LiveChatPanel user={user} onUnreadChange={setLiveChatUnread} />
          )}
        </div>
      </main>

      {/* ========================================================
          MODAL: CREATE INVOICE (With UPI QR & Cash Options)
      ======================================================== */}
      {showInvoiceModal && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={handleCreateInvoice} style={{ maxWidth: '540px' }}>
            <div className="modal-head">
              <div>
                <h2>Generate Patient Invoice</h2>
                <p>Select patient, enter billing costs, and choose payment method.</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setShowInvoiceModal(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="form-grid">
              <label className="span-2">
                Patient Name *
                <input
                  type="text"
                  required
                  value={newInv.patient}
                  onChange={(e) => setNewInv({ ...newInv, patient: e.target.value })}
                  placeholder="e.g. Rahul Sharma"
                />
              </label>

              <label className="span-2">
                Service / Treatment Description *
                <input
                  type="text"
                  required
                  value={newInv.service}
                  onChange={(e) => setNewInv({ ...newInv, service: e.target.value })}
                  placeholder="e.g. OPD Consultation &amp; ECG"
                />
              </label>

              <label>
                Base Amount (₹) *
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={newInv.base}
                  onChange={(e) => setNewInv({ ...newInv, base: e.target.value })}
                />
              </label>

              <label>
                Tax / GST (₹)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={newInv.tax}
                  onChange={(e) => setNewInv({ ...newInv, tax: e.target.value })}
                />
              </label>

              {/* Payment Method Selector */}
              <div className="span-2">
                <span style={{ fontSize: '11px', fontWeight: 800, color: '#4b6160', display: 'block' }}>
                  PAYMENT METHOD
                </span>
                <div className="pay-mode-selector">
                  <div
                    className={`pay-mode-card ${newInv.method === 'UPI' ? 'active' : ''}`}
                    onClick={() => setNewInv({ ...newInv, method: 'UPI' })}
                  >
                    <QrCode size={18} />
                    <div>
                      <div>UPI QR Code Payment</div>
                      <small style={{ fontWeight: 500, fontSize: '10px' }}>{UPI_ID}</small>
                    </div>
                  </div>

                  <div
                    className={`pay-mode-card ${newInv.method === 'Cash' ? 'active' : ''}`}
                    onClick={() => setNewInv({ ...newInv, method: 'Cash' })}
                  >
                    <IndianRupee size={18} />
                    <div>
                      <div>Cash Payment</div>
                      <small style={{ fontWeight: 500, fontSize: '10px' }}>Reception counter settlement</small>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="total-line">
              <span>Total Calculated Invoice:</span>
              <b>₹{(Number(newInv.base) + Number(newInv.tax)).toFixed(2)}</b>
            </div>

            <div className="modal-actions">
              <button type="button" className="secondary" onClick={() => setShowInvoiceModal(false)}>
                Cancel
              </button>
              <button type="submit" className="primary">
                {newInv.method === 'UPI' ? 'Create & Show UPI QR Code ↗' : 'Create & Mark Paid (Cash)'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================
          MODAL: DYNAMIC UPI QR CODE PAYMENT
      ======================================================== */}
      {qrModalBill && (
        <div className="modal-backdrop">
          <div className="modal" style={{ maxWidth: '480px' }}>
            <div className="modal-head">
              <div>
                <h2>UPI QR Code Settlement</h2>
                <p>Scan with any UPI app to pay invoice #{qrModalBill.id}</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setQrModalBill(null)}>
                <X size={18} />
              </button>
            </div>

            {(() => {
              const amountStr = qrModalBill.total.toFixed(2);
              const upiUrl = `upi://pay?pa=${UPI_ID}&pn=MediCare%20PMS&am=${amountStr}&cu=INR&tn=Invoice%20${qrModalBill.id}`;
              const qrImg = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=8&data=${encodeURIComponent(
                upiUrl
              )}`;

              return (
                <div className="qr-card-wrap">
                  <div className="qr-image-frame">
                    <img src={qrImg} alt="UPI QR Code" />
                  </div>

                  <b style={{ fontSize: '24px', color: 'var(--green)', margin: '12px 0 4px' }}>₹{amountStr}</b>
                  <small style={{ color: 'var(--muted)' }}>Payable to MediCare Healthcare ({qrModalBill.patient})</small>

                  <div className="upi-id-badge" style={{ marginTop: '14px' }}>
                    <div>
                      <small>OFFICIAL UPI ID</small>
                      <b>{UPI_ID}</b>
                    </div>
                    <button type="button" className="secondary" style={{ padding: '4px 8px' }} onClick={copyUpi}>
                      {copiedUpi ? <Check size={14} /> : <Copy size={14} />} {copiedUpi ? 'Copied' : 'Copy'}
                    </button>
                  </div>

                  <div className="modal-actions" style={{ width: '100%', marginTop: '20px' }}>
                    <button type="button" className="secondary" onClick={() => setQrModalBill(null)}>
                      Close
                    </button>
                    <button
                      type="button"
                      className="primary"
                      onClick={() => {
                        setSettlementInvoices(
                          settlementInvoices.map((inv) =>
                            inv.id === qrModalBill.id
                              ? { ...inv, paymentStatus: 'Paid', settlementStatus: 'Settled', txnId: `UPI-${Date.now().toString().slice(-8)}` }
                              : inv
                          )
                        );
                        setQrModalBill(null);
                        alert(`Invoice ${qrModalBill.id} marked as PAID via UPI!`);
                      }}
                    >
                      ✓ Confirm Payment Received (Mark as Paid)
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: ADD DOCTOR PROFILE
      ======================================================== */}
      {showDoctorModal && (
        <div className="modal-backdrop">
          <form
            className="modal"
            onSubmit={(e) => {
              e.preventDefault();
              setShowDoctorModal(false);
              alert('Doctor profile added successfully!');
            }}
          >
            <div className="modal-head">
              <div>
                <h2>Add Doctor Profile</h2>
                <p>Register a specialist doctor to the hospital medical panel.</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setShowDoctorModal(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="form-grid">
              <label>
                Doctor Full Name *
                <input required placeholder="Dr. Full Name" />
              </label>
              <label>
                Official Email *
                <input type="email" required placeholder="doctor@medicare.in" />
              </label>
              <label>
                Department *
                <select>
                  <option>Cardiology</option>
                  <option>Neurology</option>
                  <option>Orthopedics</option>
                  <option>Pediatrics</option>
                  <option>Dermatology</option>
                </select>
              </label>
              <label>
                Consultation Fee (₹) *
                <input type="number" defaultValue="650" required />
              </label>
              <label className="span-2">
                Specialization &amp; Credentials
                <input placeholder="e.g. Senior Interventional Cardiologist (MD, DM)" />
              </label>
            </div>

            <div className="modal-actions">
              <button type="button" className="secondary" onClick={() => setShowDoctorModal(false)}>
                Cancel
              </button>
              <button type="submit" className="primary">
                Save Doctor Profile
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================
          MODAL: REPLY TO PATIENT INQUIRY
      ======================================================== */}
      {showReplyModal && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={handleReplyMessage} style={{ maxWidth: '520px' }}>
            <div className="modal-head">
              <div>
                <h2>Reply to Patient Inquiry</h2>
                <p>Send an official medical response to {showReplyModal.name}</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setShowReplyModal(null)}>
                <X size={18} />
              </button>
            </div>

            <div style={{ background: '#f8fafc', padding: '12px 14px', borderRadius: '8px', marginBottom: '16px', fontSize: '12px' }}>
              <div><b>From:</b> {showReplyModal.name} ({showReplyModal.email})</div>
              <div><b>Subject:</b> {showReplyModal.subject || 'Inquiry'}</div>
              <div style={{ marginTop: '6px', color: 'var(--muted)' }}><b>Message:</b> {showReplyModal.message}</div>
            </div>

            <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, color: 'var(--muted)', marginBottom: '6px' }}>
              REPLY RESPONSE TEXT
            </label>
            <textarea
              required
              rows={4}
              style={{ width: '100%', borderRadius: '8px', border: '1px solid var(--line)', padding: '10px' }}
              placeholder="Write your clinical answer, consultation slot confirmation, or assistance details…"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
            />

            <div className="modal-actions" style={{ marginTop: '16px' }}>
              <button type="button" className="secondary" onClick={() => setShowReplyModal(null)}>
                Cancel
              </button>
              <button type="submit" className="primary">
                <Send size={14} /> Send Email Reply
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================
          MODAL: CREATE NEW DOCTOR ACCOUNT
      ======================================================== */}
      {showCreateDoctorModal && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={handleCreateDoctorAccount} style={{ maxWidth: '540px' }}>
            <div className="modal-head">
              <div>
                <h2>Create Doctor Account</h2>
                <p>Set doctor's login username, secure password, credentials, and specialization.</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setShowCreateDoctorModal(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="form-grid">
              <label>
                Doctor Full Name *
                <input
                  required
                  placeholder="e.g. Dr. Rajesh Varma"
                  value={doctorForm.name}
                  onChange={(e) => setDoctorForm({ ...doctorForm, name: e.target.value })}
                />
              </label>

              <label>
                Unique Login Username *
                <input
                  required
                  placeholder="e.g. doctor03"
                  value={doctorForm.username}
                  onChange={(e) => setDoctorForm({ ...doctorForm, username: e.target.value })}
                />
              </label>

              <label>
                Official Email Address *
                <input
                  type="email"
                  required
                  placeholder="e.g. dr.rajesh@medicare.in"
                  value={doctorForm.email}
                  onChange={(e) => setDoctorForm({ ...doctorForm, email: e.target.value })}
                />
              </label>

              <label>
                Contact Phone
                <input
                  placeholder="e.g. +91 98765 67890"
                  value={doctorForm.phone}
                  onChange={(e) => setDoctorForm({ ...doctorForm, phone: e.target.value })}
                />
              </label>

              <label className="span-2">
                Specialization &amp; Department *
                <input
                  required
                  placeholder="e.g. Senior Interventional Cardiologist (MD, DM)"
                  value={doctorForm.specialization}
                  onChange={(e) => setDoctorForm({ ...doctorForm, specialization: e.target.value })}
                />
              </label>

              <label>
                Initial Account Status
                <select
                  value={doctorForm.status}
                  onChange={(e) => setDoctorForm({ ...doctorForm, status: e.target.value })}
                >
                  <option value="active">Active (Access Enabled)</option>
                  <option value="inactive">Inactive (Access Suspended)</option>
                </select>
              </label>

              <label>
                Doctor Login Password *
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPwEye ? 'text' : 'password'}
                    required
                    placeholder="Min 6 characters"
                    value={doctorForm.password}
                    onChange={(e) => setDoctorForm({ ...doctorForm, password: e.target.value })}
                    style={{ paddingRight: '40px', width: '100%' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwEye(!showPwEye)}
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
                    title={showPwEye ? 'Hide password' : 'Show password'}
                  >
                    {showPwEye ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </label>
            </div>

            <div className="modal-actions" style={{ marginTop: '20px' }}>
              <button type="button" className="secondary" onClick={() => setShowCreateDoctorModal(false)}>
                Cancel
              </button>
              <button type="submit" className="primary">
                <UserPlus size={15} /> Create Doctor Account
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================
          MODAL: RESET DOCTOR PASSWORD
      ======================================================== */}
      {showResetDoctorPwModal && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={handleResetDoctorPassword} style={{ maxWidth: '480px' }}>
            <div className="modal-head">
              <div>
                <h2>Reset Doctor Password</h2>
                <p>
                  Set a new secure password for <b>{showResetDoctorPwModal.name}</b> (<code>{showResetDoctorPwModal.username}</code>).
                </p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setShowResetDoctorPwModal(null)}>
                <X size={18} />
              </button>
            </div>

            <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px', marginBottom: '16px', fontSize: '12px' }}>
              <div><b>Account:</b> {showResetDoctorPwModal.name}</div>
              <div><b>Login Username:</b> <code>{showResetDoctorPwModal.username}</code></div>
              <div><b>Email:</b> {showResetDoctorPwModal.email}</div>
              <small style={{ color: 'var(--muted)', display: 'block', marginTop: '4px' }}>
                Existing password is encrypted with bcrypt and cannot be displayed in plain text.
              </small>
            </div>

            <div className="form-grid">
              <label className="span-2">
                New Password *
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPwEye ? 'text' : 'password'}
                    required
                    placeholder="Enter new password (min 6 chars)"
                    value={resetDoctorPw}
                    onChange={(e) => setResetDoctorPw(e.target.value)}
                    style={{ paddingRight: '40px', width: '100%' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwEye(!showPwEye)}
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
                  >
                    {showPwEye ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </label>

              <label className="span-2">
                Confirm New Password *
                <input
                  type={showPwEye ? 'text' : 'password'}
                  required
                  placeholder="Re-enter new password"
                  value={confirmDoctorPw}
                  onChange={(e) => setConfirmDoctorPw(e.target.value)}
                />
              </label>
            </div>

            <div style={{ margin: '10px 0 16px' }}>
              <button
                type="button"
                className="secondary btn-sm"
                onClick={() => {
                  setResetDoctorPw('Medicare@2026');
                  setConfirmDoctorPw('Medicare@2026');
                }}
              >
                Auto-fill: <code>Medicare@2026</code>
              </button>
            </div>

            <div className="modal-actions">
              <button type="button" className="secondary" onClick={() => setShowResetDoctorPwModal(null)}>
                Cancel
              </button>
              <button type="submit" className="primary">
                <Key size={14} /> Save New Password
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================
          MODAL: EDIT DOCTOR / USER DETAILS
      ======================================================== */}
      {showEditDoctorModal && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={handleUpdateDoctorAccount} style={{ maxWidth: '520px' }}>
            <div className="modal-head">
              <div>
                <h2>Edit Account Details</h2>
                <p>Update credentials and clinical information for {showEditDoctorModal.name}</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setShowEditDoctorModal(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="form-grid">
              <label>
                Full Name *
                <input
                  required
                  value={showEditDoctorModal.name || ''}
                  onChange={(e) => setShowEditDoctorModal({ ...showEditDoctorModal, name: e.target.value })}
                />
              </label>

              <label>
                Username *
                <input
                  required
                  value={showEditDoctorModal.username || ''}
                  onChange={(e) => setShowEditDoctorModal({ ...showEditDoctorModal, username: e.target.value })}
                />
              </label>

              <label>
                Official Email *
                <input
                  type="email"
                  required
                  value={showEditDoctorModal.email || ''}
                  onChange={(e) => setShowEditDoctorModal({ ...showEditDoctorModal, email: e.target.value })}
                />
              </label>

              <label>
                Contact Phone
                <input
                  value={showEditDoctorModal.phone || ''}
                  onChange={(e) => setShowEditDoctorModal({ ...showEditDoctorModal, phone: e.target.value })}
                />
              </label>

              <label className="span-2">
                Specialization / Department
                <input
                  value={showEditDoctorModal.specialization || ''}
                  onChange={(e) => setShowEditDoctorModal({ ...showEditDoctorModal, specialization: e.target.value })}
                  placeholder="e.g. Senior Cardiologist"
                />
              </label>

              <label className="span-2">
                Account Status
                <select
                  value={showEditDoctorModal.status || 'active'}
                  onChange={(e) => setShowEditDoctorModal({ ...showEditDoctorModal, status: e.target.value })}
                >
                  <option value="active">Active (Access Enabled)</option>
                  <option value="inactive">Inactive (Access Suspended)</option>
                </select>
              </label>
            </div>

            <div className="modal-actions" style={{ marginTop: '20px' }}>
              <button type="button" className="secondary" onClick={() => setShowEditDoctorModal(null)}>
                Cancel
              </button>
              <button type="submit" className="primary">
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================
          MODAL: CHANGE USER ROLE (WITH CONFIRMATION)
      ======================================================== */}
      {showRoleModal && (
        <div className="modal-backdrop">
          <div className="modal" style={{ maxWidth: '500px' }}>
            <div className="modal-head">
              <div>
                <h2>Change User Role</h2>
                <p>Modify system access role and permissions for this user.</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setShowRoleModal(null)}>
                <X size={18} />
              </button>
            </div>

            <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '10px', marginBottom: '16px', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <div>
                  <b style={{ fontSize: '15px' }}>{showRoleModal.name}</b>
                  <div style={{ color: 'var(--muted)', fontSize: '12px' }}>
                    Username: <code>{showRoleModal.username || showRoleModal.email.split('@')[0]}</code>
                  </div>
                </div>
                <div>
                  <span style={{ fontSize: '10px', color: 'var(--muted)', display: 'block', textTransform: 'uppercase', fontWeight: 800 }}>
                    CURRENT ROLE
                  </span>
                  <span
                    style={{
                      display: 'inline-block',
                      padding: '3px 10px',
                      borderRadius: '12px',
                      fontSize: '11px',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      background: showRoleModal.role === 'admin' ? '#f3e8ff' : showRoleModal.role === 'doctor' ? '#e0f2fe' : '#e8f5f2',
                      color: showRoleModal.role === 'admin' ? '#7c3aed' : showRoleModal.role === 'doctor' ? '#0284c7' : '#126D5A',
                    }}
                  >
                    {showRoleModal.role}
                  </span>
                </div>
              </div>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--ink)', marginBottom: '6px' }}>
                Select New Assigned Role *
              </label>
              <select
                value={selectedNewRole}
                onChange={(e) => setSelectedNewRole(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--line)', fontSize: '14px', fontWeight: 600 }}
              >
                <option value="doctor">Doctor — Clinical consults, appointments approval &amp; digital Rx</option>
                <option value="admin">Admin — Full system administration, billing, staff &amp; user management</option>
                <option value="patient">Patient — Patient portal, appointment booking &amp; personal bills</option>
              </select>
            </div>

            <div
              style={{
                background: '#fef3c7',
                border: '1px solid #fde68a',
                color: '#92400e',
                borderRadius: '8px',
                padding: '12px',
                fontSize: '12px',
                lineHeight: 1.5,
                marginBottom: '16px',
              }}
            >
              <b>Important Security Confirmation:</b> Changing role from <b>{showRoleModal.role.toUpperCase()}</b> to{' '}
              <b>{selectedNewRole.toUpperCase()}</b> will change this user's dashboard access, permission checks, and available clinical or financial features immediately upon their next login.
            </div>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                marginBottom: '20px',
              }}
            >
              <input
                type="checkbox"
                checked={roleConfirmed}
                onChange={(e) => setRoleConfirmed(e.target.checked)}
                style={{ width: '16px', height: '16px' }}
              />
              <span>I confirm changing this user's role to {selectedNewRole.toUpperCase()}.</span>
            </label>

            <div className="modal-actions">
              <button type="button" className="secondary" onClick={() => setShowRoleModal(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="primary"
                disabled={!roleConfirmed}
                onClick={handleSaveRoleChange}
                style={{ opacity: roleConfirmed ? 1 : 0.5 }}
              >
                <ShieldCheck size={15} /> Confirm &amp; Save Role Change
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
