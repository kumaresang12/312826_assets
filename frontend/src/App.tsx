import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import BorrowersPage from './pages/BorrowersPage';
import BorrowerDetailPage from './pages/BorrowerDetailPage';
import LoanApplicationsPage from './pages/Loan-applicationsPage';
import LoanApplicationDetailPage from './pages/LoanApplicationDetailPage';
import PaymentsPage from './pages/PaymentsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/borrowers" element={<Layout><BorrowersPage /></Layout>} />
        <Route path="/borrowers/:id" element={<Layout><BorrowerDetailPage /></Layout>} />
        <Route path="/loan-applications" element={<Layout><LoanApplicationsPage /></Layout>} />
        <Route path="/loan-applications/:id" element={<Layout><LoanApplicationDetailPage /></Layout>} />
        <Route path="/payments" element={<Layout><PaymentsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;