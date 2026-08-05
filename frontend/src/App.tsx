import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import LogoutPage from './pages/LogoutPage';
import UsersPage from './pages/UsersPage';
import RequestsPage from './pages/RequestsPage';
import CancelPage from './pages/CancelPage';
import PendingPage from './pages/PendingPage';
import ApprovePage from './pages/ApprovePage';
import RejectPage from './pages/RejectPage';
import ApprovalRulesPage from './pages/Approval-rulesPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/logout" element={<LogoutPage />} />
        <Route path="/" element={<Navigate to="/requests" replace />} />
        <Route element={<Layout />}>
          <Route path="/requests" element={<RequestsPage />} />
          <Route path="/requests/:id" element={<CancelPage />} />
          <Route path="/approvals" element={<PendingPage />} />
          <Route path="/approvals/:id/approve" element={<ApprovePage />} />
          <Route path="/approvals/:id/reject" element={<RejectPage />} />
          <Route path="/admin/users" element={<UsersPage />} />
          <Route path="/admin/rules" element={<ApprovalRulesPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;