import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ClientsPage from './pages/ClientsPage';
import ClientDetailPage from './pages/ClientDetailPage';
import ConverterPage from './pages/ConvertPage';
import TimezonesPage from './pages/TimezonesPage';
import TimezoneDetailPage from './pages/TimezoneDetailPage';
import AuditLogsPage from './pages/Audit-logsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/clients" element={<Layout><ClientsPage /></Layout>} />
        <Route path="/clients/:id" element={<Layout><ClientDetailPage /></Layout>} />
        <Route path="/converter" element={<Layout><ConverterPage /></Layout>} />
        <Route path="/timezones" element={<Layout><TimezonesPage /></Layout>} />
        <Route path="/timezones/:tz_name" element={<Layout><TimezoneDetailPage /></Layout>} />
        <Route path="/audit-logs" element={<Layout><AuditLogsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;