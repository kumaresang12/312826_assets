import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import PurchaseRequestsPage from './pages/Purchase-requestsPage';
import PurchaseRequestDetailPage from './pages/SubmitPage';
import VendorsPage from './pages/VendorsPage';
import VendorDetailPage from './pages/ApprovePage';
import PurchaseOrdersPage from './pages/Purchase-ordersPage';
import PurchaseOrderDetailPage from './pages/IssuePage';
import CostCentersPage from './pages/Cost-centersPage';
import CostCenterDetailPage from './pages/AcknowledgePage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/purchase-requests" replace />} />
        <Route path="/purchase-requests" element={<Layout><PurchaseRequestsPage /></Layout>} />
        <Route path="/purchase-requests/:id" element={<Layout><PurchaseRequestDetailPage /></Layout>} />
        <Route path="/vendors" element={<Layout><VendorsPage /></Layout>} />
        <Route path="/vendors/:id" element={<Layout><VendorDetailPage /></Layout>} />
        <Route path="/purchase-orders" element={<Layout><PurchaseOrdersPage /></Layout>} />
        <Route path="/purchase-orders/:id" element={<Layout><PurchaseOrderDetailPage /></Layout>} />
        <Route path="/cost-centers" element={<Layout><CostCentersPage /></Layout>} />
        <Route path="/cost-centers/:id" element={<Layout><CostCenterDetailPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;