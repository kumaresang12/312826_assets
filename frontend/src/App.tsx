import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import DatasetsPage from './pages/DatasetsPage';
import DatasetDetailPage from './pages/DatasetDetailPage';
import ValidationsPage from './pages/ValidationsPage';
import ReconciliationsPage from './pages/ReconciliationsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/datasets" element={<Layout><DatasetsPage /></Layout>} />
        <Route path="/datasets/:id" element={<Layout><DatasetDetailPage /></Layout>} />
        <Route path="/validations" element={<Layout><ValidationsPage /></Layout>} />
        <Route path="/reconciliations" element={<Layout><ReconciliationsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;