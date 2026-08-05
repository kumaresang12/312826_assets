import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ProcurementRequestsPage from './pages/Procurement-requestsPage';
import RequestDetailPage from './pages/SubmitPage';
import ApprovalsPage from './pages/ApprovalsPage';
import ApprovalDetailPage from './pages/ApprovePage';
import PurchaseOrdersPage from './pages/Purchase-ordersPage';
import PurchaseOrderDetailPage from './pages/SendPage';
import VendorsPage from './pages/VendorsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/requests" element={<Layout><ProcurementRequestsPage /></Layout>} />
        <Route path="/requests/:id" element={<Layout><RequestDetailPage /></Layout>} />
        <Route path="/approvals" element={<Layout><ApprovalsPage /></Layout>} />
        <Route path="/approvals/:id" element={<Layout><ApprovalDetailPage /></Layout>} />
        <Route path="/purchase-orders" element={<Layout><PurchaseOrdersPage /></Layout>} />
        <Route path="/purchase-orders/:id" element={<Layout><PurchaseOrderDetailPage /></Layout>} />
        <Route path="/vendors" element={<Layout><VendorsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;