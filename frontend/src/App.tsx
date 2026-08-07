import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect, createContext, useContext } from 'react';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';
import ProfilesPage from './pages/ProfilesPage';
import SubmitPage from './pages/SubmitPage';
import ApprovePage from './pages/ApprovePage';
import RejectPage from './pages/RejectPage';
import AuditLogsPage from './pages/Audit-logsPage';
import type { UserResponse } from './types';
interface AuthContextType {
  user: UserResponse | null;
  accessToken: string | null;
  setAuth: (user: UserResponse | null, token: string | null, refresh: string | null) => void;
  logout: () => void;
}
export const AuthContext = createContext<AuthContextType>({
  user: null,
  accessToken: null,
  setAuth: () => {},
  logout: () => {}
});
export const useAuth = () => useContext(AuthContext);
function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
  const [user, setUser] = useState<UserResponse | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const storedToken = localStorage.getItem('accessToken');
    if (storedUser && storedToken) {
      setUser(JSON.parse(storedUser));
      setAccessToken(storedToken);
    }
  }, []);
  const setAuth = (u: UserResponse | null, token: string | null, refresh: string | null) => {
    setUser(u);
    setAccessToken(token);
    if (u && token) {
      localStorage.setItem('user', JSON.stringify(u));
      localStorage.setItem('accessToken', token);
      if (refresh) localStorage.setItem('refreshToken', refresh);
    }
  };
  const logout = () => {
    setUser(null);
    setAccessToken(null);
    localStorage.removeItem('user');
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
  };
  return (
    <AuthContext.Provider value={{ user, accessToken, setAuth, logout }}>
      <BrowserRouter basename={basename}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/" element={<Navigate to={user?.role === 'ADMIN' ? '/admin/dashboard' : '/profile'} />} />
          <Route path="/profile" element={<Layout><ProfilesPage /></Layout>} />
          <Route path="/profile/status" element={<Layout><SubmitPage /></Layout>} />
          <Route path="/admin/dashboard" element={<Layout><DashboardPage /></Layout>} />
          <Route path="/admin/profiles" element={<Layout><ApprovePage /></Layout>} />
          <Route path="/admin/profiles/:id" element={<Layout><RejectPage /></Layout>} />
          <Route path="/admin/audit-logs" element={<Layout><AuditLogsPage /></Layout>} />
        </Routes>
      </BrowserRouter>
    </AuthContext.Provider>
  );
}
export default App;