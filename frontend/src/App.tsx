import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import LogoutPage from './pages/LogoutPage';
import MePage from './pages/MePage';
import UsersPage from './pages/UsersPage';
import CategoriesPage from './pages/CategoriesPage';
import AnalyticsPage from './pages/AnalyticsPage';
import ExpensesPage from './pages/ExpensesPage';
import SubmitPage from './pages/SubmitPage';
import ApprovePage from './pages/ApprovePage';
import RejectPage from './pages/RejectPage';
import MarkPaidPage from './pages/Mark-paidPage';
import ExportPage from './pages/ExportPage';
import PresignedUrlPage from './pages/Presigned-urlPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/logout" element={<LogoutPage />} />
        <Route path="/" element={<Navigate to="/expenses" replace />} />
        <Route path="/me" element={<Layout><MePage /></Layout>} />
        <Route path="/users" element={<Layout><UsersPage /></Layout>} />
        <Route path="/categories" element={<Layout><CategoriesPage /></Layout>} />
        <Route path="/categories/:id" element={<Layout><AnalyticsPage /></Layout>} />
        <Route path="/expenses" element={<Layout><ExpensesPage /></Layout>} />
        <Route path="/expenses/new" element={<Layout><SubmitPage /></Layout>} />
        <Route path="/expenses/:id" element={<Layout><PresignedUrlPage /></Layout>} />
        <Route path="/approvals" element={<Layout><ApprovePage /></Layout>} />
        <Route path="/approvals/history" element={<Layout><RejectPage /></Layout>} />
        <Route path="/mark-paid" element={<Layout><MarkPaidPage /></Layout>} />
        <Route path="/export" element={<Layout><ExportPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;