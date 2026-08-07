import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import InvoicesPage from './pages/InvoicesPage';
import InvoiceDetailPage from './pages/ValidatePage';
import SuppliersPage from './pages/SuppliersPage';
import SupplierDetailPage from './pages/VerifyPage';
import PaymentsPage from './pages/PaymentsPage';
import ApprovalRulesPage from './pages/Approval-rulesPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/invoices" replace />} />
        <Route path="/invoices" element={<Layout><InvoicesPage /></Layout>} />
        <Route path="/invoices/:id" element={<Layout><InvoiceDetailPage /></Layout>} />
        <Route path="/suppliers" element={<Layout><SuppliersPage /></Layout>} />
        <Route path="/suppliers/:id" element={<Layout><SupplierDetailPage /></Layout>} />
        <Route path="/payments" element={<Layout><PaymentsPage /></Layout>} />
        <Route path="/approval-rules" element={<Layout><ApprovalRulesPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;