import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import IncidentsPage from './pages/IncidentsPage';
import AnomaliesPage from './pages/AnomaliesPage';
import RecommendationsPage from './pages/RecommendationsPage';
import OperationsPage from './pages/OperationsPage';
import AuditPage from './pages/Agent-decisionsPage';

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/incidents" element={<IncidentsPage />} />
          <Route path="/anomalies" element={<AnomaliesPage />} />
          <Route path="/recommendations" element={<RecommendationsPage />} />
          <Route path="/operations" element={<OperationsPage />} />
          <Route path="/audit" element={<AuditPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;