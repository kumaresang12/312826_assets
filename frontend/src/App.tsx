import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import VerifyEmailPage from './pages/Verify-emailPage';
import ForgotPasswordPage from './pages/Forgot-passwordPage';
import ResetPasswordPage from './pages/Reset-passwordPage';
import DashboardPage from './pages/MePage';
import UsersPage from './pages/UsersPage';
import UserDetailPage from './pages/SessionsPage';
import RolesPage from './pages/RolesPage';
import RoleDetailPage from './pages/PermissionsPage';
import AuditLogsPage from './pages/Audit-logsPage';
import ProfilePage from './pages/RefreshPage';
import ChangePasswordPage from './pages/Change-passwordPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/change-password" element={<Layout><ChangePasswordPage /></Layout>} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/users" element={<Layout><UsersPage /></Layout>} />
        <Route path="/users/:id" element={<Layout><UserDetailPage /></Layout>} />
        <Route path="/roles" element={<Layout><RolesPage /></Layout>} />
        <Route path="/roles/:id" element={<Layout><RoleDetailPage /></Layout>} />
        <Route path="/audit-logs" element={<Layout><AuditLogsPage /></Layout>} />
        <Route path="/profile" element={<Layout><ProfilePage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;