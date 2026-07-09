import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import MigrationPhasesPage from './pages/MigrationPhasesPage';
import PhaseDetailPage from './pages/PhaseDetailPage';
import ServicesPage from './pages/ServicesPage';
import ServiceDetailPage from './pages/ServiceDetailPage';
import DeploymentsPage from './pages/DeploymentsPage';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export default function App() {
  return (
    <BrowserRouter basename={BASE}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/phases" element={<MigrationPhasesPage />} />
          <Route path="/phases/:id" element={<PhaseDetailPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/services/:id" element={<ServiceDetailPage />} />
          <Route path="/deployments" element={<DeploymentsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}