import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import StudentsPage from './pages/StudentsPage'
import BulkImportPage from './pages/Bulk-importPage'
import DuplicatesPage from './pages/DuplicatesPage'
import MergePage from './pages/MergePage'
import ExportPage from './pages/ExportPage'
import AttendanceSummaryPage from './pages/Attendance-summaryPage'
import AuditLogsPage from './pages/Audit-logsPage'
import EmergencyContactsPage from './pages/Emergency-contactsPage'
import ClassesPage from './pages/ClassesPage'
import AttendancePage from './pages/AttendancePage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/students" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/students/:id" element={<Layout><AttendanceSummaryPage /></Layout>} />
        <Route path="/students/bulk-import" element={<Layout><BulkImportPage /></Layout>} />
        <Route path="/students/duplicates" element={<Layout><DuplicatesPage /></Layout>} />
        <Route path="/students/merge" element={<Layout><MergePage /></Layout>} />
        <Route path="/students/export" element={<Layout><ExportPage /></Layout>} />
        <Route path="/emergency-contacts" element={<Layout><EmergencyContactsPage /></Layout>} />
        <Route path="/classes" element={<Layout><ClassesPage /></Layout>} />
        <Route path="/classes/:id" element={<Layout><ClassesPage /></Layout>} />
        <Route path="/attendance" element={<Layout><AttendancePage /></Layout>} />
        <Route path="/audit-logs" element={<Layout><AuditLogsPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App