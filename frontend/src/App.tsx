import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import RegistrationsPage from './pages/RegistrationsPage';
import RegistrationDetailPage from './pages/Check-emailPage';
import RegistrationFormPage from './pages/Check-phonePage';
import AuditLogsPage from './pages/Audit-logsPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/register" element={<Layout><RegistrationFormPage /></Layout>} />
        <Route path="/registrations" element={<Layout><RegistrationsPage /></Layout>} />
        <Route path="/registrations/:id" element={<Layout><RegistrationDetailPage /></Layout>} />
        <Route path="/audit-logs" element={<Layout><AuditLogsPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;