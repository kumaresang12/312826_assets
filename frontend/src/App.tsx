import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import TravelRequestsPage from './pages/Travel-requestsPage';
import TravelRequestDetailPage from './pages/SubmitPage';
import ApprovalsPage from './pages/ApprovalsPage';
import EmployeesPage from './pages/EmployeesPage';
import ActivityLogsPage from './pages/Activity-logsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/requests" replace />} />
        <Route path="/requests" element={<Layout><TravelRequestsPage /></Layout>} />
        <Route path="/requests/:id" element={<Layout><TravelRequestDetailPage /></Layout>} />
        <Route path="/approvals" element={<Layout><ApprovalsPage /></Layout>} />
        <Route path="/employees" element={<Layout><EmployeesPage /></Layout>} />
        <Route path="/activity-logs" element={<Layout><ActivityLogsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;