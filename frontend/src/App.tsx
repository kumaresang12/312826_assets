import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import CustomersPage from './pages/CustomersPage';
import LoansPage from './pages/LoansPage';
import PaymentsPage from './pages/PaymentsPage';
import CustomerDetailPage from './pages/CustomerDetailPage';
import LoanDetailPage from './pages/LoanDetailPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/customers" element={<Layout><CustomersPage /></Layout>} />
        <Route path="/customers/:id" element={<Layout><CustomerDetailPage /></Layout>} />
        <Route path="/loans" element={<Layout><LoansPage /></Layout>} />
        <Route path="/loans/:id" element={<Layout><LoanDetailPage /></Layout>} />
        <Route path="/payments" element={<Layout><PaymentsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;