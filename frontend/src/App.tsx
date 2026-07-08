import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ServicesPage from './pages/ServicesPage';
import ParallelRunsPage from './pages/Parallel-runsPage';
import ComplianceChecksPage from './pages/Compliance-checksPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/parallel-runs" element={<ParallelRunsPage />} />
          <Route path="/compliance" element={<ComplianceChecksPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;