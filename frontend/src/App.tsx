import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ClaimsPage from './pages/ClaimsPage';
import ClaimDetailPage from './pages/SubmitPage';
import PolicyholdersPage from './pages/PolicyholdersPage';
import PolicyholderDetailPage from './pages/DocumentsPage';
import ApprovalsPage from './pages/ApprovalsPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/claims" element={<Layout><ClaimsPage /></Layout>} />
        <Route path="/claims/:id" element={<Layout><ClaimDetailPage /></Layout>} />
        <Route path="/policyholders" element={<Layout><PolicyholdersPage /></Layout>} />
        <Route path="/policyholders/:id" element={<Layout><PolicyholderDetailPage /></Layout>} />
        <Route path="/approvals" element={<Layout><ApprovalsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;