import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ServicesPage from './pages/ServicesPage';
import ServiceDetailPage from './pages/ServiceDetailPage';
import ValidationTestsPage from './pages/ValidationTestsPage';
import ChecklistPage from './pages/ChecklistPage';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const basename = BASE;

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/services/:id" element={<ServiceDetailPage />} />
          <Route path="/validation" element={<ValidationTestsPage />} />
          <Route path="/checklist" element={<ChecklistPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;