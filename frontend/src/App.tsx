import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import EmployeesPage from './pages/EmployeesPage';
import EmployeeDetailPage from './pages/EmployeeDetailPage';
import ProvisioningTasksPage from './pages/Provisioning-tasksPage';
import ComplianceChecksPage from './pages/Compliance-checksPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/employees" element={<Layout><EmployeesPage /></Layout>} />
        <Route path="/employees/:id" element={<Layout><EmployeeDetailPage /></Layout>} />
        <Route path="/provisioning" element={<Layout><ProvisioningTasksPage /></Layout>} />
        <Route path="/compliance" element={<Layout><ComplianceChecksPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;