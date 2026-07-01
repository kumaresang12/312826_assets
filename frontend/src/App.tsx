import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import RegisterPage from './pages/RegisterPage';
import VerifyEmailPage from './pages/Verify-emailPage';
import LoginPage from './pages/LoginPage';
import ProfilePage from './pages/ProfilePage';
import ChangePasswordPage from './pages/Change-passwordPage';
import LoginHistoryPage from './pages/Login-historyPage';
import { useState, useEffect, createContext } from 'react';
import { get_session } from './api-client';
import type { StudentProfile } from './types';

export const AuthContext = createContext<{
  student: StudentProfile | null;
  setStudent: (s: StudentProfile | null) => void;
  loading: boolean;
}>({ student: null, setStudent: () => {}, loading: true });

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkSession = async () => {
      try {
        const session = await get_session();
        if (session.authenticated) {
          setStudent(session.student);
        }
      } catch {
        setStudent(null);
      } finally {
        setLoading(false);
      }
    };
    checkSession();
  }, []);

  if (loading) {
    return <div className="loading-screen"><div className="spinner"></div></div>;
  }

  return (
    <AuthContext.Provider value={{ student, setStudent, loading }}>
      <BrowserRouter basename={basename}>
        <Routes>
          <Route path="/login" element={student ? <Navigate to="/dashboard" /> : <LoginPage />} />
          <Route path="/register" element={student ? <Navigate to="/dashboard" /> : <RegisterPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/dashboard" element={student ? <Layout><DashboardContent /></Layout> : <Navigate to="/login" />} />
          <Route path="/profile" element={student ? <Layout><ProfilePage /></Layout> : <Navigate to="/login" />} />
          <Route path="/security" element={student ? <Layout><SecurityContent /></Layout> : <Navigate to="/login" />} />
          <Route path="/" element={<Navigate to={student ? "/dashboard" : "/login"} />} />
        </Routes>
      </BrowserRouter>
    </AuthContext.Provider>
  );
}

function DashboardContent() {
  const { student } = useContext(AuthContext);
  const navigate = useNavigate();
  return (
    <div className="dashboard-page">
      <h1>Welcome, {student?.first_name}!</h1>
      <p className="subtitle">Manage your student account and settings</p>
      <div className="dashboard-cards">
        <div className="dashboard-card" onClick={() => navigate('/profile')}>
          <div className="card-icon">👤</div>
          <h3>View Profile</h3>
          <p>View and edit your personal information</p>
        </div>
        <div className="dashboard-card" onClick={() => navigate('/security')}>
          <div className="card-icon">🔒</div>
          <h3>Security Settings</h3>
          <p>Change password and view login history</p>
        </div>
      </div>
      <div className="profile-summary">
        <h2>Account Summary</h2>
        <div className="summary-grid">
          <div className="summary-item">
            <span className="label">Email</span>
            <span className="value">{student?.email}</span>
          </div>
          <div className="summary-item">
            <span className="label">Student ID</span>
            <span className="value">{student?.student_id}</span>
          </div>
          <div className="summary-item">
            <span className="label">Account Status</span>
            <span className={`status-pill status-${student?.account_status}`}>{student?.account_status}</span>
          </div>
          <div className="summary-item">
            <span className="label">Email Verified</span>
            <span className="value">{student?.email_verified ? '✓ Yes' : '✗ No'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function SecurityContent() {
  return (
    <div className="security-page">
      <h1>Security Settings</h1>
      <div className="security-sections">
        <ChangePasswordPage />
        <LoginHistoryPage />
      </div>
    </div>
  );
}

import { useContext } from 'react';
import { useNavigate } from 'react-router-dom';

export default App;