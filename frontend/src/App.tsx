import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RefreshPage from './pages/RefreshPage';
import LogoutPage from './pages/LogoutPage';
import UsersPage from './pages/UsersPage';
import BulkPage from './pages/BulkPage';
import ProfilesPage from './pages/ProfilesPage';
import MePage from './pages/MePage';
import CoursesPage from './pages/CoursesPage';
import EnrollmentRequestsPage from './pages/Enrollment-requestsPage';
import EnrollmentsPage from './pages/EnrollmentsPage';
import AuditLogsPage from './pages/Audit-logsPage';
import { BASE } from './api-client';

const basename = BASE.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/login" />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/refresh" element={<RefreshPage />} />
        <Route path="/logout" element={<LogoutPage />} />
        <Route path="/users" element={<Layout><UsersPage /></Layout>} />
        <Route path="/bulk" element={<Layout><BulkPage /></Layout>} />
        <Route path="/profiles" element={<Layout><ProfilesPage /></Layout>} />
        <Route path="/me" element={<Layout><MePage /></Layout>} />
        <Route path="/courses" element={<Layout><CoursesPage /></Layout>} />
        <Route path="/enrollment-requests" element={<Layout><EnrollmentRequestsPage /></Layout>} />
        <Route path="/enrollments" element={<Layout><EnrollmentsPage /></Layout>} />
        <Route path="/audit-logs" element={<Layout><AuditLogsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;