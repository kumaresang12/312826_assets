import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import TenantsPage from './pages/TenantsPage';
import UsersPage from './pages/UsersPage';
import StudentsPage from './pages/StudentsPage';
import ProgramsPage from './pages/ProgramsPage';
import CohortsPage from './pages/CohortsPage';
import CoursesPage from './pages/CoursesPage';
import SessionsPage from './pages/SessionsPage';
import AttendancePage from './pages/AttendancePage';
import LeaveRequestsPage from './pages/LeaveRequestsPage';
import BiometricDevicesPage from './pages/BiometricDevicesPage';
import LocationsPage from './pages/LocationsPage';
import ReportsPage from './pages/ReportsPage';
import ReportSchedulesPage from './pages/ReportSchedulesPage';
import AuditLogsPage from './pages/AuditLogsPage';
import NotificationsPage from './pages/NotificationsPage';
import SystemPage from './pages/SystemPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/tenants" element={<Layout><TenantsPage /></Layout>} />
        <Route path="/users" element={<Layout><UsersPage /></Layout>} />
        <Route path="/students" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/programs" element={<Layout><ProgramsPage /></Layout>} />
        <Route path="/cohorts" element={<Layout><CohortsPage /></Layout>} />
        <Route path="/courses" element={<Layout><CoursesPage /></Layout>} />
        <Route path="/sessions" element={<Layout><SessionsPage /></Layout>} />
        <Route path="/attendance" element={<Layout><AttendancePage /></Layout>} />
        <Route path="/leave-requests" element={<Layout><LeaveRequestsPage /></Layout>} />
        <Route path="/devices" element={<Layout><BiometricDevicesPage /></Layout>} />
        <Route path="/locations" element={<Layout><LocationsPage /></Layout>} />
        <Route path="/reports" element={<Layout><ReportsPage /></Layout>} />
        <Route path="/reports/schedules" element={<Layout><ReportSchedulesPage /></Layout>} />
        <Route path="/audit-logs" element={<Layout><AuditLogsPage /></Layout>} />
        <Route path="/notifications" element={<Layout><NotificationsPage /></Layout>} />
        <Route path="/settings" element={<Layout><SystemPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;