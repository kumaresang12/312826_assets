import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import InvoicesPage from './pages/InvoicesPage';
import ProcessPage from './pages/ProcessPage';
import ApprovePage from './pages/ApprovePage';
import RejectPage from './pages/RejectPage';
import EscalatePage from './pages/EscalatePage';
import VendorsPage from './pages/VendorsPage';
import PurchaseOrdersPage from './pages/Purchase-ordersPage';
import ComplaintsPage from './pages/ComplaintsPage';
import AnalyzePage from './pages/AnalyzePage';
import ResolvePage from './pages/ResolvePage';
import CustomersPage from './pages/CustomersPage';
import SupplyChainEventsPage from './pages/Supply-chain-eventsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/invoices" element={<Layout><InvoicesPage /></Layout>} />
        <Route path="/invoices/:id/process" element={<Layout><ProcessPage /></Layout>} />
        <Route path="/invoices/:id/approve" element={<Layout><ApprovePage /></Layout>} />
        <Route path="/invoices/:id/reject" element={<Layout><RejectPage /></Layout>} />
        <Route path="/invoices/:id/escalate" element={<Layout><EscalatePage /></Layout>} />
        <Route path="/vendors" element={<Layout><VendorsPage /></Layout>} />
        <Route path="/purchase-orders" element={<Layout><PurchaseOrdersPage /></Layout>} />
        <Route path="/complaints" element={<Layout><ComplaintsPage /></Layout>} />
        <Route path="/complaints/:id/analyze" element={<Layout><AnalyzePage /></Layout>} />
        <Route path="/complaints/:id/resolve" element={<Layout><ResolvePage /></Layout>} />
        <Route path="/customers" element={<Layout><CustomersPage /></Layout>} />
        <Route path="/supply-chain-events" element={<Layout><SupplyChainEventsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;