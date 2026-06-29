import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import LogoutPage from './pages/LogoutPage'
import MePage from './pages/MePage'
import DashboardPage from './pages/DashboardPage'
import ClassesPage from './pages/ClassesPage'
import RosterPage from './pages/RosterPage'
import StudentsPage from './pages/StudentsPage'
import RecordsPage from './pages/RecordsPage'
import MarkPage from './pages/MarkPage'
import BulkActionsPage from './pages/Bulk-actionsPage'
import DailySummaryPage from './pages/Daily-summaryPage'
import StudentAttendancePage from './pages/Student-attendancePage'
import './App.css'

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={BASE}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/logout" element={<LogoutPage />} />
        <Route path="/*" element={
          <Layout>
            <Routes>
              <Route path="me" element={<MePage />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="classes" element={<ClassesPage />} />
              <Route path="classes/:id/roster" element={<RosterPage />} />
              <Route path="students" element={<StudentsPage />} />
              <Route path="attendance/records" element={<RecordsPage />} />
              <Route path="attendance/records/:id" element={<MarkPage />} />
              <Route path="attendance/mark" element={<MarkPage />} />
              <Route path="attendance/bulk-actions" element={<BulkActionsPage />} />
              <Route path="reports/daily-summary" element={<DailySummaryPage />} />
              <Route path="reports/student-attendance" element={<StudentAttendancePage />} />
            </Routes>
          </Layout>
        } />
      </Routes>
    </BrowserRouter>
  )
}

export default App