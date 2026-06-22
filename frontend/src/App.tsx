import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ApplicationsPage from './pages/ApplicationsPage';
import WavesPage from './pages/WavesPage';
import DeploymentsPage from './pages/DeploymentsPage';
import ApplicationDetailPage from './pages/ApplicationDetailPage';
import WaveDetailPage from './pages/WaveDetailPage';
import DeploymentDetailPage from './pages/DeploymentDetailPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/waves" element={<Layout><WavesPage /></Layout>} />
        <Route path="/waves/:id" element={<Layout><WaveDetailPage /></Layout>} />
        <Route path="/applications" element={<Layout><ApplicationsPage /></Layout>} />
        <Route path="/applications/:id" element={<Layout><ApplicationDetailPage /></Layout>} />
        <Route path="/deployments" element={<Layout><DeploymentsPage /></Layout>} />
        <Route path="/deployments/:id" element={<Layout><DeploymentDetailPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;