import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import StudentsPage from './pages/StudentsPage';
import BulkImportPage from './pages/Bulk-importPage';
import DuplicatesPage from './pages/DuplicatesPage';
import MergePage from './pages/MergePage';
import ExportPage from './pages/ExportPage';
import EmergencyContactsPage from './pages/Emergency-contactsPage';
import MedicalInfoPage from './pages/Medical-infoPage';
import AttendancePage from './pages/AttendancePage';
import AuditLogPage from './pages/Audit-logPage';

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
        <Route path="/students/duplicates/merge" element={<Layout><MergePage /></Layout>} />
        <Route path="/students/export" element={<Layout><ExportPage /></Layout>} />
        <Route path="/students/:studentId/emergency-contacts" element={<Layout><EmergencyContactsPage /></Layout>} />
        <Route path="/students/:studentId/medical-info" element={<Layout><MedicalInfoPage /></Layout>} />
        <Route path="/students/:studentId/attendance" element={<Layout><AttendancePage /></Layout>} />
        <Route path="/students/:studentId/audit-log" element={<Layout><AuditLogPage /></Layout>} />
        <Route path="/attendance" element={<Layout><AttendancePage /></Layout>} />
        <Route path="/attendance/bulk" element={<Layout><AttendancePage /></Layout>} />
        <Route path="/attendance/by-class" element={<Layout><AttendancePage /></Layout>} />
        <Route path="/attendance/history" element={<Layout><AttendancePage /></Layout>} />
        <Route path="/attendance/:attendanceId" element={<Layout><AttendancePage /></Layout>} />
        <Route path="/dashboard/attendance-trends" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/dashboard/chronic-absentees" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/dashboard/widgets" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/notifications" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/notifications/:notificationId" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/notifications/:notificationId/resend" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/notification-templates" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/notification-templates/:templateId" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/reports" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/reports/:reportId" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/reports/:reportId/download" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/scheduled-reports" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/scheduled-reports/:scheduledReportId" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/workflows" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/workflows/:workflowId" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/workflows/:workflowId/toggle" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/tasks" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/tasks/:taskId" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/grades" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/grades/:gradeId" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/sections" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/sections/:sectionId" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/users" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/users/:userId" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/audit-logs" element={<Layout><AuditLogPage /></Layout>} />
        <Route path="/settings" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/academic-years" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/academic-years/:academicYearId" element={<Layout><StudentsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;