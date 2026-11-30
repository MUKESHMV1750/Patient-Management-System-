import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider, useSelector } from 'react-redux';
import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import { store } from './app/store';
import Layout from './components/Layout';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Patients from './pages/Patients';
import Billing from './pages/Billing';
import Messages from './pages/Messages';
import PatientDashboard from './pages/PatientDashboard';
import DoctorDashboard from './pages/DoctorDashboard';
import AdminDashboard from './pages/AdminDashboard';
import './styles.css';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error('Unhandled React error:', error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '40px', fontFamily: 'sans-serif', maxWidth: '600px', margin: '40px auto', background: '#fff', border: '1px solid #ffd4d1', borderRadius: '8px' }}>
          <h2 style={{ color: '#b42318', marginTop: 0 }}>Something went wrong</h2>
          <pre style={{ whiteSpace: 'pre-wrap', background: '#fff0f0', padding: '16px', borderRadius: '6px', fontSize: '13px' }}>
            {this.state.error?.message || String(this.state.error)}
          </pre>
          <button onClick={() => window.location.reload()} style={{ padding: '8px 16px', background: 'var(--green)', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// Global Protected Route (Requires Login)
function Protected({ children }) {
  const token = useSelector((s) => s.auth.token);
  return token ? children : <Navigate to="/login" replace />;
}

// Role-Specific Route Guards (Strict Access Control)
function PatientRoute({ children }) {
  const { token, user } = useSelector((s) => s.auth);
  if (!token) return <Navigate to="/login" replace />;
  if (user?.role && user.role !== 'patient') {
    return <Navigate to={user.role === 'doctor' ? '/doctor/dashboard' : '/admin/dashboard'} replace />;
  }
  return children;
}

function DoctorRoute({ children }) {
  const { token, user } = useSelector((s) => s.auth);
  if (!token) return <Navigate to="/login" replace />;
  if (user?.role && user.role !== 'doctor') {
    return <Navigate to={user.role === 'patient' ? '/patient/dashboard' : '/admin/dashboard'} replace />;
  }
  return children;
}

function AdminRoute({ children }) {
  const { token, user } = useSelector((s) => s.auth);
  if (!token) return <Navigate to="/login" replace />;
  if (user?.role && user.role !== 'admin') {
    return <Navigate to={user.role === 'doctor' ? '/doctor/dashboard' : '/patient/dashboard'} replace />;
  }
  return children;
}

// Dynamic Admin Module Route Handler
function AdminModuleWrapper() {
  const { module } = useParams();
  return <AdminDashboard initialModule={module || 'overview'} />;
}

// Role-based Router for general /dashboard access
function RoleDashboardRedirect() {
  const { token, user } = useSelector((s) => s.auth);
  if (!token) return <Navigate to="/login" replace />;
  if (user?.role === 'patient') return <Navigate to="/patient/dashboard" replace />;
  if (user?.role === 'doctor') return <Navigate to="/doctor/dashboard" replace />;
  return <Navigate to="/admin/dashboard" replace />;
}

function App() {
  return (
    <Routes>
      {/* Public Pages */}
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />

      {/* Role-Based Dedicated Portals */}
      <Route
        path="/patient/dashboard"
        element={
          <PatientRoute>
            <PatientDashboard />
          </PatientRoute>
        }
      />

      <Route
        path="/doctor/dashboard"
        element={
          <DoctorRoute>
            <DoctorDashboard />
          </DoctorRoute>
        }
      />

      {/* Admin Portal & Submodules */}
      <Route
        path="/admin/dashboard"
        element={
          <AdminRoute>
            <AdminDashboard initialModule="overview" />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/:module"
        element={
          <AdminRoute>
            <AdminModuleWrapper />
          </AdminRoute>
        }
      />

      {/* Default Dashboard Redirector */}
      <Route path="/dashboard" element={<RoleDashboardRedirect />} />

      {/* Clinical Workspace Subroutes */}
      <Route
        element={
          <Protected>
            <Layout />
          </Protected>
        }
      >
        <Route path="/patients" element={<Patients />} />
        <Route path="/billing" element={<Billing />} />
        <Route path="/messages" element={<Messages />} />
      </Route>

      {/* Catch-all Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <Provider store={store}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </Provider>
    </ErrorBoundary>
  </React.StrictMode>
);
