import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import PipelinesPage from './pages/PipelinesPage';
import PipelineDetailPage from './pages/ExecutePage';
import MigrationJobsPage from './pages/Migration-jobsPage';
import JobDetailPage from './pages/PausePage';
import CheckpointsPage from './pages/CheckpointsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/pipelines" element={<Layout><PipelinesPage /></Layout>} />
        <Route path="/pipelines/:id" element={<Layout><PipelineDetailPage /></Layout>} />
        <Route path="/jobs" element={<Layout><MigrationJobsPage /></Layout>} />
        <Route path="/jobs/:id" element={<Layout><JobDetailPage /></Layout>} />
        <Route path="/checkpoints" element={<Layout><CheckpointsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;