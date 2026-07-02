import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import ClassesPage from './pages/ClassesPage'
import StudentsPage from './pages/StudentsPage'
import AttendancePage from './pages/AttendancePage'
import NotificationsPage from './pages/NotificationsPage'

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')
  
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/classes" element={<Layout><ClassesPage /></Layout>} />
        <Route path="/students" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/attendance" element={<Layout><AttendancePage /></Layout>} />
        <Route path="/notifications" element={<Layout><NotificationsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App