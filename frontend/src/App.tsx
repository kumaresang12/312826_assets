import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect, createContext } from 'react';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import VerifyEmailPage from './pages/Verify-emailPage';
import ResendVerificationPage from './pages/Resend-verificationPage';
import ForgotPasswordPage from './pages/Forgot-passwordPage';
import ResetPasswordPage from './pages/Reset-passwordPage';
import ChangePasswordPage from './pages/Change-passwordPage';
import MePage from './pages/MePage';
import UsersPage from './pages/UsersPage';
import RolesPage from './pages/RolesPage';
import PermissionsPage from './pages/PermissionsPage';
import SessionsPage from './pages/SessionsPage';
import { UserProfileResponse } from './types';
import { get_current_user } from './api-client';
export const AuthContext = createContext<{
  user: UserProfileResponse | null;
  setUser: (u: UserProfileResponse | null) => void;
  isAuthenticated: boolean;
  loading: boolean;
}>({ user: null, setUser: () => {}, isAuthenticated: false, loading: true });
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  const [user, setUser] = useState<UserProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (token) {
      get_current_user()
        .then(setUser)
        .catch(() => localStorage.removeItem('access_token'))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);
  const isAuthenticated = !!user;
  return (
    <AuthContext.Provider value={{ user, setUser, isAuthenticated, loading }}>
      <BrowserRouter basename={basename}>
        <Routes>
          <Route path="/login" element={!isAuthenticated && !loading ? <LoginPage /> : <Navigate to="/dashboard" />} />
          <Route path="/register" element={!isAuthenticated && !loading ? <RegisterPage /> : <Navigate to="/dashboard" />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/resend-verification" element={<ResendVerificationPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route element={<Layout />}>
            <Route path="/dashboard" element={isAuthenticated ? <MePage /> : <Navigate to="/login" />} />
            <Route path="/profile" element={isAuthenticated ? <MePage /> : <Navigate to="/login" />} />
            <Route path="/profile/change-password" element={isAuthenticated ? <ChangePasswordPage /> : <Navigate to="/login" />} />
            <Route path="/profile/sessions" element={isAuthenticated ? <SessionsPage /> : <Navigate to="/login" />} />
            <Route path="/users" element={isAuthenticated ? <UsersPage /> : <Navigate to="/login" />} />
            <Route path="/users/:id" element={isAuthenticated ? <UsersPage /> : <Navigate to="/login" />} />
            <Route path="/roles" element={isAuthenticated ? <RolesPage /> : <Navigate to="/login" />} />
            <Route path="/permissions" element={isAuthenticated ? <PermissionsPage /> : <Navigate to="/login" />} />
            <Route path="/sessions" element={isAuthenticated ? <SessionsPage /> : <Navigate to="/login" />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthContext.Provider>
  );
}
export default App;