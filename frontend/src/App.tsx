import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import StudentsPage from './pages/StudentsPage';
import BulkImportPage from './pages/Bulk-importPage';
import DuplicatesPage from './pages/DuplicatesPage';
import MergePage from './pages/MergePage';
import ExportPage from './pages/ExportPage';
import AuditTrailPage from './pages/Audit-trailPage';
import AttendancePage from './pages/AttendancePage';
import EmergencyContactsPage from './pages/Emergency-contactsPage';
import ClassesPage from './pages/ClassesPage';
import BulkPage from './pages/BulkPage';
import AttendanceTrendsPage from './pages/Attendance-trendsPage';
import ChronicAbsenteeismPage from './pages/Chronic-absenteeismPage';
import WidgetsPage from './pages/WidgetsPage';
import NotificationsPage from './pages/NotificationsPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/students" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/students/bulk-import" element={<Layout><BulkImportPage /></Layout>} />
        <Route path="/students/duplicates" element={<Layout><DuplicatesPage /></Layout>} />
        <Route path="/students/merge" element={<Layout><MergePage /></Layout>} />
        <Route path="/students/export" element={<Layout><ExportPage /></Layout>} />
        <Route path="/students/:id" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/students/:id/audit-trail" element={<Layout><AuditTrailPage /></Layout>} />
        <Route path="/students/:id/attendance" element={<Layout><AttendancePage /></Layout>} />
        <Route path="/attendance" element={<Layout><AttendancePage /></Layout>} />
        <Route path="/attendance/bulk" element={<Layout><BulkPage /></Layout>} />
        <Route path="/attendance/:id/audit-trail" element={<Layout><AuditTrailPage /></Layout>} />
        <Route path="/emergency-contacts" element={<Layout><EmergencyContactsPage /></Layout>} />
        <Route path="/emergency-contacts/:id" element={<Layout><EmergencyContactsPage /></Layout>} />
        <Route path="/classes" element={<Layout><ClassesPage /></Layout>} />
        <Route path="/classes/:id" element={<Layout><ClassesPage /></Layout>} />
        <Route path="/classes/:id/students" element={<Layout><ClassesPage /></Layout>} />
        <Route path="/dashboard/attendance-trends" element={<Layout><AttendanceTrendsPage /></Layout>} />
        <Route path="/dashboard/chronic-absenteeism" element={<Layout><ChronicAbsenteeismPage /></Layout>} />
        <Route path="/dashboard/widgets" element={<Layout><WidgetsPage /></Layout>} />
        <Route path="/notifications" element={<Layout><NotificationsPage /></Layout>} />
        <Route path="/notifications/:id" element={<Layout><NotificationsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;