import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ResourcesPage from './pages/ResourcesPage';
import MigrationsPage from './pages/MigrationsPage';
import PipelinesPage from './pages/PipelinesPage';
import ResourceDetailPage from './pages/ResourceDetailPage';
import MigrationDetailPage from './pages/MigrationDetailPage';
import PipelineDetailPage from './pages/PipelineDetailPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/resources" element={<Layout><ResourcesPage /></Layout>} />
        <Route path="/resources/:id" element={<Layout><ResourceDetailPage /></Layout>} />
        <Route path="/migrations" element={<Layout><MigrationsPage /></Layout>} />
        <Route path="/migrations/:id" element={<Layout><MigrationDetailPage /></Layout>} />
        <Route path="/pipelines" element={<Layout><PipelinesPage /></Layout>} />
        <Route path="/pipelines/:id" element={<Layout><PipelineDetailPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;