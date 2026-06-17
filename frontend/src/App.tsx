import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import CustomersPage from './pages/CustomersPage';
import CustomerDetailPage from './pages/CustomerDetailPage';
import LoanApplicationsPage from './pages/Loan-applicationsPage';
import ApplicationDetailPage from './pages/ApprovePage';
import LoansPage from './pages/LoansPage';
import LoanDetailPage from './pages/DisbursePage';
import RepaymentsPage from './pages/RepaymentsPage';
import RecordPaymentPage from './pages/Record-paymentPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/customers" element={<Layout><CustomersPage /></Layout>} />
        <Route path="/customers/:id" element={<Layout><CustomerDetailPage /></Layout>} />
        <Route path="/applications" element={<Layout><LoanApplicationsPage /></Layout>} />
        <Route path="/applications/:id" element={<Layout><ApplicationDetailPage /></Layout>} />
        <Route path="/loans" element={<Layout><LoansPage /></Layout>} />
        <Route path="/loans/:id" element={<Layout><LoanDetailPage /></Layout>} />
        <Route path="/repayments" element={<Layout><RepaymentsPage /></Layout>} />
        <Route path="/repayments/:id" element={<Layout><RecordPaymentPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;