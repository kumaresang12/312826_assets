import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import BorrowersPage from './pages/BorrowersPage';
import LoanApplicationsPage from './pages/Loan-applicationsPage';
import PaymentsPage from './pages/PaymentsPage';
import DocumentsPage from './pages/DocumentsPage';
import BorrowerDetailPage from './pages/SubmitPage';
import ApplicationDetailPage from './pages/ApprovePage';
import PaymentDetailPage from './pages/ProcessPage';
import DocumentDetailPage from './pages/VerifyPage';
import RejectPage from './pages/RejectPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/borrowers" element={<Layout><BorrowersPage /></Layout>} />
        <Route path="/borrowers/:id" element={<Layout><BorrowerDetailPage /></Layout>} />
        <Route path="/applications" element={<Layout><LoanApplicationsPage /></Layout>} />
        <Route path="/applications/:id" element={<Layout><ApplicationDetailPage /></Layout>} />
        <Route path="/applications/:id/reject" element={<Layout><RejectPage /></Layout>} />
        <Route path="/payments" element={<Layout><PaymentsPage /></Layout>} />
        <Route path="/payments/:id" element={<Layout><PaymentDetailPage /></Layout>} />
        <Route path="/documents" element={<Layout><DocumentsPage /></Layout>} />
        <Route path="/documents/:id" element={<Layout><DocumentDetailPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;