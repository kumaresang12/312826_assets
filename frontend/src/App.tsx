import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import PipelinesPage from './pages/PipelinesPage';
import PipelineDetailPage from './pages/PipelineDetailPage';
import SyncJobsPage from './pages/SyncJobsPage';
import TransformationRulesPage from './pages/TransformationRulesPage';
import ErrorLogsPage from './pages/ErrorLogsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/pipelines" element={<Layout><PipelinesPage /></Layout>} />
        <Route path="/pipelines/:id" element={<Layout><PipelineDetailPage /></Layout>} />
        <Route path="/sync-jobs" element={<Layout><SyncJobsPage /></Layout>} />
        <Route path="/transformation-rules" element={<Layout><TransformationRulesPage /></Layout>} />
        <Route path="/error-logs" element={<Layout><ErrorLogsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;