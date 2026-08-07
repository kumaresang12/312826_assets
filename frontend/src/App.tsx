import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ClaimsListPage from './pages/Expense-claimsPage';
import ClaimDetailPage from './pages/SubmitPage';
import ApprovalsPage from './pages/ApprovalsPage';
import ApprovalDetailPage from './pages/ApprovePage';
import CategoriesPage from './pages/Expense-categoriesPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/claims" element={<Layout><ClaimsListPage /></Layout>} />
        <Route path="/claims/:id" element={<Layout><ClaimDetailPage /></Layout>} />
        <Route path="/approvals" element={<Layout><ApprovalsPage /></Layout>} />
        <Route path="/approvals/:id" element={<Layout><ApprovalDetailPage /></Layout>} />
        <Route path="/categories" element={<Layout><CategoriesPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;