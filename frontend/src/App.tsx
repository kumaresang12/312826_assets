import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import TransportsPage from './pages/TransportsPage';
import TransportDetailPage from './pages/TransportDetailPage';
import DriversPage from './pages/DriversPage';
import DriverDetailPage from './pages/DriverDetailPage';
import AuditLogsPage from './pages/Audit-logsPage';
import UsersPage from './pages/UsersPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/transports" element={<Layout><TransportsPage /></Layout>} />
        <Route path="/transports/:id" element={<Layout><TransportDetailPage /></Layout>} />
        <Route path="/drivers" element={<Layout><DriversPage /></Layout>} />
        <Route path="/drivers/:id" element={<Layout><DriverDetailPage /></Layout>} />
        <Route path="/audit-logs" element={<Layout><AuditLogsPage /></Layout>} />
        <Route path="/users" element={<Layout><UsersPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;