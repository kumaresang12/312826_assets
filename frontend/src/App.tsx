import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import LeaveRequestsPage from './pages/Leave-requestsPage';
import ApprovalTasksPage from './pages/Approval-tasksPage';
import LeaveBalancesPage from './pages/Leave-balancesPage';
import { BASE } from './api-client';

const basename = BASE.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<LeaveBalancesPage />} />
          <Route path="/requests" element={<LeaveRequestsPage />} />
          <Route path="/approvals" element={<ApprovalTasksPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;