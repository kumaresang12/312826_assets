import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import DeploymentsPage from './pages/DeploymentsPage';
import DeploymentDetailPage from './pages/DeploymentDetailPage';
import IncidentsPage from './pages/IncidentsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/deployments" element={<Layout><DeploymentsPage /></Layout>} />
        <Route path="/deployments/:id" element={<Layout><DeploymentDetailPage /></Layout>} />
        <Route path="/incidents" element={<Layout><IncidentsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;