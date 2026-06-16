import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import VerifyEmailPage from './pages/Verify-emailPage';
import ResendVerificationPage from './pages/Resend-verificationPage';
import ForgotPasswordPage from './pages/Forgot-passwordPage';
import ResetPasswordPage from './pages/Reset-passwordPage';
import ChangePasswordPage from './pages/Change-passwordPage';
import RefreshPage from './pages/RefreshPage';
import LogoutPage from './pages/LogoutPage';
import MePage from './pages/MePage';
import UsersPage from './pages/UsersPage';
import RolesPage from './pages/RolesPage';
import PermissionsPage from './pages/PermissionsPage';
import SessionsPage from './pages/SessionsPage';
import RevokeAllPage from './pages/Revoke-allPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/resend-verification" element={<ResendVerificationPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/dashboard" element={<Layout><MePage /></Layout>} />
        <Route path="/profile" element={<Layout><MePage /></Layout>} />
        <Route path="/profile/security" element={<Layout><ChangePasswordPage /></Layout>} />
        <Route path="/sessions" element={<Layout><SessionsPage /></Layout>} />
        <Route path="/users" element={<Layout><UsersPage /></Layout>} />
        <Route path="/users/:id" element={<Layout><UsersPage /></Layout>} />
        <Route path="/roles" element={<Layout><RolesPage /></Layout>} />
        <Route path="/permissions" element={<Layout><PermissionsPage /></Layout>} />
        <Route path="/refresh" element={<RefreshPage />} />
        <Route path="/logout" element={<LogoutPage />} />
        <Route path="/revoke-all" element={<Layout><RevokeAllPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;