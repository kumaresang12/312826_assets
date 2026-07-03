import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import RequestsPage from './pages/RequestsPage';
import ApprovalsPage from './pages/ApprovalsPage';
import TechniciansPage from './pages/TechniciansPage';
import AssignmentsPage from './pages/AssignmentsPage';

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/requests" element={<RequestsPage />} />
          <Route path="/approvals" element={<ApprovalsPage />} />
          <Route path="/technicians" element={<TechniciansPage />} />
          <Route path="/assignments" element={<AssignmentsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;