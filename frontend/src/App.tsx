import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/SummaryPage';
import AttendancePage from './pages/AttendancePage';
import LeaveRequestsPage from './pages/Leave-requestsPage';
import EmployeesPage from './pages/EmployeesPage';
import LeaveBalancesPage from './pages/Leave-balancesPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/attendance" element={<Layout><AttendancePage /></Layout>} />
        <Route path="/leave-requests" element={<Layout><LeaveRequestsPage /></Layout>} />
        <Route path="/employees" element={<Layout><EmployeesPage /></Layout>} />
        <Route path="/leave-balances" element={<Layout><LeaveBalancesPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;