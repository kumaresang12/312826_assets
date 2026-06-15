import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import StudentsPage from './pages/StudentsPage'
import DocumentsPage from './pages/DocumentsPage'
import AttendanceSummaryPage from './pages/Attendance-summaryPage'
import ProgramsPage from './pages/ProgramsPage'
import BatchesPage from './pages/BatchesPage'
import CoursesPage from './pages/CoursesPage'
import InstructorsPage from './pages/InstructorsPage'
import SchedulesPage from './pages/SchedulesPage'
import AttendanceSessionsPage from './pages/Attendance-sessionsPage'
import AttendanceRecordsPage from './pages/AttendanceRecordsPage'
import LeaveRequestsPage from './pages/LeaveRequestsPage'
import DepartmentsPage from './pages/DepartmentsPage'
import RoomsPage from './pages/RoomsPage'
import ReportsPage from './pages/ReportsPage'
import NotificationsPage from './pages/NotificationsPage'
import EnrollmentsPage from './pages/EnrollmentsPage'
import UsersPage from './pages/UsersPage'
import SettingsPage from './pages/SettingsPage'
import AuditLogsPage from './pages/AuditLogsPage'
const basename = import.meta.env.BASE_URL.replace(/\/$/, '')
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/students" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/students/:id/documents" element={<Layout><DocumentsPage /></Layout>} />
        <Route path="/students/:id/attendance-summary" element={<Layout><AttendanceSummaryPage /></Layout>} />
        <Route path="/programs" element={<Layout><ProgramsPage /></Layout>} />
        <Route path="/batches" element={<Layout><BatchesPage /></Layout>} />
        <Route path="/courses" element={<Layout><CoursesPage /></Layout>} />
        <Route path="/instructors" element={<Layout><InstructorsPage /></Layout>} />
        <Route path="/schedules" element={<Layout><SchedulesPage /></Layout>} />
        <Route path="/attendance-sessions" element={<Layout><AttendanceSessionsPage /></Layout>} />
        <Route path="/attendance-records" element={<Layout><AttendanceRecordsPage /></Layout>} />
        <Route path="/leave-requests" element={<Layout><LeaveRequestsPage /></Layout>} />
        <Route path="/departments" element={<Layout><DepartmentsPage /></Layout>} />
        <Route path="/rooms" element={<Layout><RoomsPage /></Layout>} />
        <Route path="/reports" element={<Layout><ReportsPage /></Layout>} />
        <Route path="/notifications" element={<Layout><NotificationsPage /></Layout>} />
        <Route path="/enrollments" element={<Layout><EnrollmentsPage /></Layout>} />
        <Route path="/users" element={<Layout><UsersPage /></Layout>} />
        <Route path="/settings" element={<Layout><SettingsPage /></Layout>} />
        <Route path="/audit-logs" element={<Layout><AuditLogsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}
export default App