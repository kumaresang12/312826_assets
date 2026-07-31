import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import LocationsPage from './pages/LocationsPage';
import LoginPage from './pages/LoginPage';
import AuditLogsPage from './pages/Audit-logsPage';
import TimezonesPage from './pages/TimezonesPage';
import BulkImportPage from './pages/Bulk-importPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><LocationsPage /></Layout>} />
        <Route path="/admin" element={<Layout><LoginPage /></Layout>} />
        <Route path="/admin/audit" element={<Layout><AuditLogsPage /></Layout>} />
        <Route path="/admin/timezones" element={<Layout><TimezonesPage /></Layout>} />
        <Route path="/admin/bulk-import" element={<Layout><BulkImportPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;