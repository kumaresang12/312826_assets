import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import EmployeesPage from './pages/EmployeesPage';
import EmployeeDetailPage from './pages/ApprovePage';
import TasksPage from './pages/TasksPage';
import TaskDetailPage from './pages/CompletePage';
import DocumentsPage from './pages/DocumentsPage';
import DocumentDetailPage from './pages/VerifyPage';
import AtRiskPage from './pages/At-riskPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/employees" element={<Layout><EmployeesPage /></Layout>} />
        <Route path="/employees/:id" element={<Layout><EmployeeDetailPage /></Layout>} />
        <Route path="/tasks" element={<Layout><TasksPage /></Layout>} />
        <Route path="/tasks/:id" element={<Layout><TaskDetailPage /></Layout>} />
        <Route path="/documents" element={<Layout><DocumentsPage /></Layout>} />
        <Route path="/documents/:id" element={<Layout><DocumentDetailPage /></Layout>} />
        <Route path="/at-risk" element={<Layout><AtRiskPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;