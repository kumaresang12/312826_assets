import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import PatientsPage from './pages/PatientsPage';
import PatientDetailPage from './pages/PatientDetailPage';
import ProvidersPage from './pages/ProvidersPage';
import AppointmentsPage from './pages/AppointmentsPage';
import MedicalRecordsPage from './pages/Medical-recordsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/patients" element={<Layout><PatientsPage /></Layout>} />
        <Route path="/patients/:id" element={<Layout><PatientDetailPage /></Layout>} />
        <Route path="/providers" element={<Layout><ProvidersPage /></Layout>} />
        <Route path="/appointments" element={<Layout><AppointmentsPage /></Layout>} />
        <Route path="/medical-records" element={<Layout><MedicalRecordsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;