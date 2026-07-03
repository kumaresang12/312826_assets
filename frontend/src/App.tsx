import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';
import VerifyEmailPage from './pages/Verify-emailPage';
import ForgotPasswordPage from './pages/ForgotPage';
import ResetPasswordPage from './pages/ResetPage';
import DashboardPage from './pages/StepsPage';
import ProfilePage from './pages/StudentsPage';
import StudentProfileDetailPage from './pages/Profile-picturePage';
import PasswordPage from './pages/PasswordPage';
import AuditLogsPage from './pages/Audit-logsPage';
import { BASE } from './api-client';

const basename = BASE.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/profile" element={<Layout><ProfilePage /></Layout>} />
        <Route path="/students/:id" element={<Layout><StudentProfileDetailPage /></Layout>} />
        <Route path="/password" element={<Layout><PasswordPage /></Layout>} />
        <Route path="/audit-logs" element={<Layout><AuditLogsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;