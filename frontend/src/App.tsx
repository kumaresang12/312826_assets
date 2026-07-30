import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import LoginPage from './pages/LoginPage';
import ChangePasswordPage from './pages/Change-passwordPage';
import PatientsPage from './pages/PatientsPage';
import PatientDetailPage from './pages/Check-duplicatesPage';
import UsersPage from './pages/UsersPage';
import AuditLogsPage from './pages/Audit-logsPage';
import ExportPage from './pages/ExportPage';
import LogoutPage from './pages/LogoutPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  const token = localStorage.getItem('token');
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/logout" element={<LogoutPage />} />
        <Route path="/change-password" element={<ChangePasswordPage />} />
        <Route path="/" element={token ? <Layout><DashboardPage /></Layout> : <Navigate to="/login" />} />
        <Route path="/patients" element={token ? <Layout><PatientsPage /></Layout> : <Navigate to="/login" />} />
        <Route path="/patients/:id" element={token ? <Layout><PatientDetailPage /></Layout> : <Navigate to="/login" />} />
        <Route path="/users" element={token ? <Layout><UsersPage /></Layout> : <Navigate to="/login" />} />
        <Route path="/audit-logs" element={token ? <Layout><AuditLogsPage /></Layout> : <Navigate to="/login" />} />
        <Route path="/export" element={token ? <Layout><ExportPage /></Layout> : <Navigate to="/login" />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;