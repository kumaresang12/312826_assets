import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect, createContext, useContext } from 'react';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/MePage';
import ProfilePage from './pages/MembersPage';
import BorrowingsPage from './pages/BorrowingsPage';
import BorrowingDetailPage from './pages/RenewPage';
import NotificationsPage from './pages/NotificationsPage';
import ChangePasswordPage from './pages/Change-passwordPage';
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
interface AuthContextType {
  token: string | null;
  setToken: (token: string | null) => void;
  logout: () => void;
}
export const AuthContext = createContext<AuthContextType>({
  token: null,
  setToken: () => {},
  logout: () => {}
});
export const useAuth = () => useContext(AuthContext);
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { token } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
}
function App() {
  const [token, setTokenState] = useState<string | null>(() => localStorage.getItem('auth_token'));
  const setToken = (newToken: string | null) => {
    setTokenState(newToken);
    if (newToken) localStorage.setItem('auth_token', newToken);
    else localStorage.removeItem('auth_token');
  };
  const logout = () => setToken(null);
  useEffect(() => {
    const stored = localStorage.getItem('auth_token');
    if (stored) setTokenState(stored);
  }, []);
  return (
    <AuthContext.Provider value={{ token, setToken, logout }}>
      <BrowserRouter basename={BASE}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<ProtectedRoute><Layout><DashboardPage /></Layout></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Layout><ProfilePage /></Layout></ProtectedRoute>} />
          <Route path="/borrowings" element={<ProtectedRoute><Layout><BorrowingsPage /></Layout></ProtectedRoute>} />
          <Route path="/borrowings/:id" element={<ProtectedRoute><Layout><BorrowingDetailPage /></Layout></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute><Layout><NotificationsPage /></Layout></ProtectedRoute>} />
          <Route path="/change-password" element={<ProtectedRoute><Layout><ChangePasswordPage /></Layout></ProtectedRoute>} />
        </Routes>
      </BrowserRouter>
    </AuthContext.Provider>
  );
}
export default App;