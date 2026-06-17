import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import PatientsPage from './pages/PatientsPage';
import ProvidersPage from './pages/ProvidersPage';
import AppointmentsPage from './pages/AppointmentsPage';
import MedicalRecordsPage from './pages/Medical-recordsPage';
import InvoicesPage from './pages/InvoicesPage';
import PatientDetailPage from './pages/PatientDetailPage';
import ProviderDetailPage from './pages/ProviderDetailPage';
import AppointmentDetailPage from './pages/AppointmentDetailPage';
import MedicalRecordDetailPage from './pages/MedicalRecordDetailPage';
import InvoiceDetailPage from './pages/InvoiceDetailPage';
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
        <Route path="/providers/:id" element={<Layout><ProviderDetailPage /></Layout>} />
        <Route path="/appointments" element={<Layout><AppointmentsPage /></Layout>} />
        <Route path="/appointments/:id" element={<Layout><AppointmentDetailPage /></Layout>} />
        <Route path="/medical-records" element={<Layout><MedicalRecordsPage /></Layout>} />
        <Route path="/medical-records/:id" element={<Layout><MedicalRecordDetailPage /></Layout>} />
        <Route path="/billing" element={<Layout><InvoicesPage /></Layout>} />
        <Route path="/billing/:id" element={<Layout><InvoiceDetailPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;