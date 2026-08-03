import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import MigrationTasksPage from './pages/Migration-tasksPage';
import MigrationTaskDetailPage from './pages/MigrationTaskDetailPage';
import DeploymentsPage from './pages/DeploymentsPage';
import DeploymentDetailPage from './pages/DeploymentDetailPage';
import QualityMetricsPage from './pages/Quality-metricsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/tasks" element={<Layout><MigrationTasksPage /></Layout>} />
        <Route path="/tasks/:id" element={<Layout><MigrationTaskDetailPage /></Layout>} />
        <Route path="/deployments" element={<Layout><DeploymentsPage /></Layout>} />
        <Route path="/deployments/:id" element={<Layout><DeploymentDetailPage /></Layout>} />
        <Route path="/metrics" element={<Layout><QualityMetricsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;