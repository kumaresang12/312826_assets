import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect, createContext, useContext } from 'react';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import ChangePasswordPage from './pages/Change-passwordPage';
import DashboardPage from './pages/DashboardPage';
import PatientsPage from './pages/PatientsPage';
import PatientRegistrationPage from './pages/Check-duplicatesPage';
import PatientDetailPage from './pages/ExportPage';
import UsersPage from './pages/UsersPage';
import UserDetailPage from './pages/Reset-passwordPage';
import AuditLogsPage from './pages/Audit-logsPage';
import LogoutPage from './pages/LogoutPage';
import type { UserResponse } from './types';

interface AuthContextType {
  user: UserResponse | null;
  token: string | null;
  setAuth: (user: UserResponse | null, token: string | null) => void;
  requiresPasswordChange: boolean;
  setRequiresPasswordChange: (v: boolean) => void;
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  setAuth: () => {},
  requiresPasswordChange: false,
  setRequiresPasswordChange: () => {},
});

export const useAuth = () => useContext(AuthContext);

function App() {
  const [user, setUser] = useState<UserResponse | null>(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'));
  const [requiresPasswordChange, setRequiresPasswordChange] = useState(() => {
    return localStorage.getItem('requiresPasswordChange') === 'true';
  });

  const setAuth = (u: UserResponse | null, t: string | null) => {
    setUser(u);
    setToken(t);
    if (u && t) {
      localStorage.setItem('user', JSON.stringify(u));
      localStorage.setItem('token', t);
    } else {
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      localStorage.removeItem('requiresPasswordChange');
    }
  };

  useEffect(() => {
    if (requiresPasswordChange) {
      localStorage.setItem('requiresPasswordChange', 'true');
    } else {
      localStorage.removeItem('requiresPasswordChange');
    }
  }, [requiresPasswordChange]);

  const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

  return (
    <AuthContext.Provider value={{ user, token, setAuth, requiresPasswordChange, setRequiresPasswordChange }}>
      <BrowserRouter basename={basename}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/change-password" element={token ? <ChangePasswordPage /> : <Navigate to="/login" />} />
          <Route path="/logout" element={<LogoutPage />} />
          <Route path="/" element={token ? (requiresPasswordChange ? <Navigate to="/change-password" /> : <Navigate to="/dashboard" />) : <Navigate to="/login" />} />
          <Route path="/dashboard" element={token && !requiresPasswordChange ? <Layout><DashboardPage /></Layout> : <Navigate to={requiresPasswordChange ? "/change-password" : "/login"} />} />
          <Route path="/patients" element={token && !requiresPasswordChange ? <Layout><PatientsPage /></Layout> : <Navigate to="/login" />} />
          <Route path="/patients/new" element={token && !requiresPasswordChange ? <Layout><PatientRegistrationPage /></Layout> : <Navigate to="/login" />} />
          <Route path="/patients/:id" element={token && !requiresPasswordChange ? <Layout><PatientDetailPage /></Layout> : <Navigate to="/login" />} />
          <Route path="/users" element={token && !requiresPasswordChange && user?.role === 'admin' ? <Layout><UsersPage /></Layout> : <Navigate to="/login" />} />
          <Route path="/users/:id" element={token && !requiresPasswordChange && user?.role === 'admin' ? <Layout><UserDetailPage /></Layout> : <Navigate to="/login" />} />
          <Route path="/audit-logs" element={token && !requiresPasswordChange && user?.role === 'admin' ? <Layout><AuditLogsPage /></Layout> : <Navigate to="/login" />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </BrowserRouter>
    </AuthContext.Provider>
  );
}

export default App;