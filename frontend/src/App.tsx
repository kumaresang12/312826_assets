import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import StudentsPage from './pages/StudentsPage';
import StudentDetailPage from './pages/StudentDetailPage';
import VerificationsPage from './pages/VerificationsPage';
import ConsentsPage from './pages/ConsentsPage';
import AuditLogsPage from './pages/Audit-logsPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/students" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/students/:id" element={<Layout><StudentDetailPage /></Layout>} />
        <Route path="/verifications" element={<Layout><VerificationsPage /></Layout>} />
        <Route path="/consents" element={<Layout><ConsentsPage /></Layout>} />
        <Route path="/audit-logs" element={<Layout><AuditLogsPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;