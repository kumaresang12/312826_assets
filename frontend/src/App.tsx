import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import PolicyholdersPage from './pages/PolicyholdersPage';
import PolicyholderDetailPage from './pages/Verify-eligibilityPage';
import ClaimsPage from './pages/ClaimsPage';
import ClaimDetailPage from './pages/Advance-workflowPage';
import PaymentsPage from './pages/PaymentsPage';
import RecentClaimsPage from './pages/Recent-claimsPage';
import PendingApprovalsPage from './pages/Pending-approvalsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/policyholders" element={<Layout><PolicyholdersPage /></Layout>} />
        <Route path="/policyholders/:id" element={<Layout><PolicyholderDetailPage /></Layout>} />
        <Route path="/claims" element={<Layout><ClaimsPage /></Layout>} />
        <Route path="/claims/:id" element={<Layout><ClaimDetailPage /></Layout>} />
        <Route path="/payments" element={<Layout><PaymentsPage /></Layout>} />
        <Route path="/recent-claims" element={<Layout><RecentClaimsPage /></Layout>} />
        <Route path="/pending-approvals" element={<Layout><PendingApprovalsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;