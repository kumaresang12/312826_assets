import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import DeploymentsPage from './pages/DeploymentsPage';
import DeploymentDetailPage from './pages/DeploymentDetailPage';
import EnvironmentsPage from './pages/EnvironmentsPage';
import EnvironmentDetailPage from './pages/EnvironmentDetailPage';
import ValidationReportsPage from './pages/ValidationReportsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/deployments" element={<Layout><DeploymentsPage /></Layout>} />
        <Route path="/deployments/:id" element={<Layout><DeploymentDetailPage /></Layout>} />
        <Route path="/environments" element={<Layout><EnvironmentsPage /></Layout>} />
        <Route path="/environments/:id" element={<Layout><EnvironmentDetailPage /></Layout>} />
        <Route path="/validation-reports" element={<Layout><ValidationReportsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;