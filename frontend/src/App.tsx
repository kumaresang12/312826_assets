import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import PatientsPage from './pages/PatientsPage';
import PatientDetailPage from './pages/PatientDetailPage';
import EncountersPage from './pages/EncountersPage';
import EncounterDetailPage from './pages/EncounterDetailPage';
import PrescriptionsPage from './pages/PrescriptionsPage';
import AuditLogsPage from './pages/Audit-logsPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/patients" element={<Layout><PatientsPage /></Layout>} />
        <Route path="/patients/:id" element={<Layout><PatientDetailPage /></Layout>} />
        <Route path="/encounters" element={<Layout><EncountersPage /></Layout>} />
        <Route path="/encounters/:id" element={<Layout><EncounterDetailPage /></Layout>} />
        <Route path="/prescriptions" element={<Layout><PrescriptionsPage /></Layout>} />
        <Route path="/audit-logs" element={<Layout><AuditLogsPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;