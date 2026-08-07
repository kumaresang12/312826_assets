import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import TenantsPage from './pages/TenantsPage';
import TenantDetailPage from './pages/TenantDetailPage';
import InvoicesPage from './pages/InvoicesPage';
import InvoiceDetailPage from './pages/InvoiceDetailPage';
import PaymentsPage from './pages/PaymentsPage';
import PaymentDetailPage from './pages/PaymentDetailPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/tenants" element={<Layout><TenantsPage /></Layout>} />
        <Route path="/tenants/:id" element={<Layout><TenantDetailPage /></Layout>} />
        <Route path="/invoices" element={<Layout><InvoicesPage /></Layout>} />
        <Route path="/invoices/:id" element={<Layout><InvoiceDetailPage /></Layout>} />
        <Route path="/payments" element={<Layout><PaymentsPage /></Layout>} />
        <Route path="/payments/:id" element={<Layout><PaymentDetailPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;