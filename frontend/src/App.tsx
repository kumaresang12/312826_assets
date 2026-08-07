import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import TravelRequestsPage from './pages/Travel-requestsPage';
import TravelRequestDetailPage from './pages/SubmitPage';
import ApprovalsPage from './pages/ApprovalsPage';
import ApprovalDetailPage from './pages/ApprovePage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/travel-requests" element={<Layout><TravelRequestsPage /></Layout>} />
        <Route path="/travel-requests/:id" element={<Layout><TravelRequestDetailPage /></Layout>} />
        <Route path="/approvals" element={<Layout><ApprovalsPage /></Layout>} />
        <Route path="/approvals/:id" element={<Layout><ApprovalDetailPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;