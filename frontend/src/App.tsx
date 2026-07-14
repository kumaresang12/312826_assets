import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';
import VerifyEmailPage from './pages/Verify-emailPage';
import ResendVerificationPage from './pages/Resend-verificationPage';
import ResetPasswordPage from './pages/Reset-passwordPage';
import ConfirmPage from './pages/ConfirmPage';
import UsersPage from './pages/UsersPage';
import SendOtpPage from './pages/Send-otpPage';
import VerifyOtpPage from './pages/Verify-otpPage';
import ProgramsPage from './pages/ProgramsPage';
import ProgressPage from './pages/ProgressPage';

export default function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/resend-verification" element={<ResendVerificationPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/reset-password/confirm" element={<ConfirmPage />} />
        <Route element={<Layout>{null}</Layout>}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="/users/:id" element={<UsersPage />} />
          <Route path="/send-otp" element={<SendOtpPage />} />
          <Route path="/verify-otp" element={<VerifyOtpPage />} />
          <Route path="/programs" element={<ProgramsPage />} />
          <Route path="/progress" element={<ProgressPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}