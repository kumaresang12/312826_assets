import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import VendorsPage from './pages/VendorsPage';
import VendorDetailPage from './pages/SubmitPage';
import DocumentsPage from './pages/DocumentsPage';
import ApprovalsPage from './pages/ApprovalsPage';
import ApprovalDetailPage from './pages/DecidePage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/vendors" element={<Layout><VendorsPage /></Layout>} />
        <Route path="/vendors/:id" element={<Layout><VendorDetailPage /></Layout>} />
        <Route path="/documents" element={<Layout><DocumentsPage /></Layout>} />
        <Route path="/approvals" element={<Layout><ApprovalsPage /></Layout>} />
        <Route path="/approvals/:id" element={<Layout><ApprovalDetailPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;