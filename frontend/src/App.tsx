import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import PipelinesPage from './pages/PipelinesPage';
import PipelineDetailPage from './pages/TriggerPage';
import BuildsPage from './pages/BuildsPage';
import BuildDetailPage from './pages/CancelPage';
import EnvironmentsPage from './pages/EnvironmentsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/pipelines" element={<Layout><PipelinesPage /></Layout>} />
        <Route path="/pipelines/:id" element={<Layout><PipelineDetailPage /></Layout>} />
        <Route path="/builds" element={<Layout><BuildsPage /></Layout>} />
        <Route path="/builds/:id" element={<Layout><BuildDetailPage /></Layout>} />
        <Route path="/environments" element={<Layout><EnvironmentsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;