import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import WorkloadsPage from './pages/WorkloadsPage';
import WorkloadDetailPage from './pages/WorkloadDetailPage';
import ValidationsPage from './pages/ValidationsPage';
import ConfigurationsPage from './pages/ConfigurationsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/workloads" element={<Layout><WorkloadsPage /></Layout>} />
        <Route path="/workloads/:id" element={<Layout><WorkloadDetailPage /></Layout>} />
        <Route path="/validations" element={<Layout><ValidationsPage /></Layout>} />
        <Route path="/configurations" element={<Layout><ConfigurationsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;