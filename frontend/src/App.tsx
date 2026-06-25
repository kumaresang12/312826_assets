import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import SyncJobsPage from './pages/Sync-jobsPage';
import SyncJobDetailPage from './pages/TriggerPage';
import ExceptionsPage from './pages/ExceptionsPage';
import ExceptionDetailPage from './pages/ApprovePage';
import AuditLogsPage from './pages/Audit-logsPage';
import AuditLogDetailPage from './pages/RejectPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/sync-jobs" element={<Layout><SyncJobsPage /></Layout>} />
        <Route path="/sync-jobs/:id" element={<Layout><SyncJobDetailPage /></Layout>} />
        <Route path="/exceptions" element={<Layout><ExceptionsPage /></Layout>} />
        <Route path="/exceptions/:id" element={<Layout><ExceptionDetailPage /></Layout>} />
        <Route path="/audit-logs" element={<Layout><AuditLogsPage /></Layout>} />
        <Route path="/audit-logs/:id" element={<Layout><AuditLogDetailPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;