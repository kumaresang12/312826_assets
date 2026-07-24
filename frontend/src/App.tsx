import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import StudentsPage from './pages/StudentsPage'
import AttendancePage from './pages/AttendancePage'
import BulkPage from './pages/BulkPage'
import AbsenceRequestsPage from './pages/Absence-requestsPage'
import ClassesPage from './pages/ClassesPage'
import AttendanceSummaryPage from './pages/Attendance-summaryPage'

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={<Layout><AttendanceSummaryPage /></Layout>} />
        <Route path="/students" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/attendance" element={<Layout><AttendancePage /></Layout>} />
        <Route path="/bulk-attendance" element={<Layout><BulkPage /></Layout>} />
        <Route path="/absence-requests" element={<Layout><AbsenceRequestsPage /></Layout>} />
        <Route path="/classes" element={<Layout><ClassesPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App