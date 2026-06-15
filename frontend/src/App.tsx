import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import InvoicesPage from './pages/InvoicesPage';
import VendorsPage from './pages/VendorsPage';
import PurchaseOrdersPage from './pages/Purchase-ordersPage';
import ComplaintsPage from './pages/ComplaintsPage';
import CustomersPage from './pages/CustomersPage';
import SupplyChainEventsPage from './pages/Supply-chain-eventsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/invoices" element={<Layout><InvoicesPage /></Layout>} />
        <Route path="/invoices/:id" element={<Layout><InvoicesPage /></Layout>} />
        <Route path="/vendors" element={<Layout><VendorsPage /></Layout>} />
        <Route path="/vendors/:id" element={<Layout><VendorsPage /></Layout>} />
        <Route path="/purchase-orders" element={<Layout><PurchaseOrdersPage /></Layout>} />
        <Route path="/purchase-orders/:id" element={<Layout><PurchaseOrdersPage /></Layout>} />
        <Route path="/complaints" element={<Layout><ComplaintsPage /></Layout>} />
        <Route path="/complaints/:id" element={<Layout><ComplaintsPage /></Layout>} />
        <Route path="/customers" element={<Layout><CustomersPage /></Layout>} />
        <Route path="/customers/:id" element={<Layout><CustomersPage /></Layout>} />
        <Route path="/supply-chain" element={<Layout><SupplyChainEventsPage /></Layout>} />
        <Route path="/supply-chain/:id" element={<Layout><SupplyChainEventsPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}