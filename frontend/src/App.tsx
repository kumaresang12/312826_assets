import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import CustomersPage from './pages/CustomersPage';
import CustomerDetailPage from './pages/CustomerDetailPage';
import LoanApplicationsPage from './pages/LoanApplicationsPage';
import LoanApplicationDetailPage from './pages/LoanApplicationDetailPage';
import DocumentsPage from './pages/DocumentsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/customers" element={<Layout><CustomersPage /></Layout>} />
        <Route path="/customers/:id" element={<Layout><CustomerDetailPage /></Layout>} />
        <Route path="/loan-applications" element={<Layout><LoanApplicationsPage /></Layout>} />
        <Route path="/loan-applications/:id" element={<Layout><LoanApplicationDetailPage /></Layout>} />
        <Route path="/documents" element={<Layout><DocumentsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;