import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import PatientsPage from './pages/PatientsPage';
import PatientDetailPage from './pages/PatientDetailPage';
import AppointmentsPage from './pages/AppointmentsPage';
import AppointmentDetailPage from './pages/AppointmentDetailPage';
import MedicalRecordsPage from './pages/MedicalRecordsPage';
import MedicalRecordDetailPage from './pages/MedicalRecordDetailPage';
import ProvidersPage from './pages/ProvidersPage';
import ProviderDetailPage from './pages/ProviderDetailPage';

export default function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
  
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/patients" element={<Layout><PatientsPage /></Layout>} />
        <Route path="/patients/:id" element={<Layout><PatientDetailPage /></Layout>} />
        <Route path="/appointments" element={<Layout><AppointmentsPage /></Layout>} />
        <Route path="/appointments/:id" element={<Layout><AppointmentDetailPage /></Layout>} />
        <Route path="/medical-records" element={<Layout><MedicalRecordsPage /></Layout>} />
        <Route path="/medical-records/:id" element={<Layout><MedicalRecordDetailPage /></Layout>} />
        <Route path="/providers" element={<Layout><ProvidersPage /></Layout>} />
        <Route path="/providers/:id" element={<Layout><ProviderDetailPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}