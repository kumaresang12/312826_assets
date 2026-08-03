import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import LogoutPage from './pages/LogoutPage'
import MePage from './pages/MePage'
import AppointmentsPage from './pages/AppointmentsPage'
import DoctorsPage from './pages/DoctorsPage'
import AvailabilityPage from './pages/AvailabilityPage'
import AvailabilitySlotsPage from './pages/Availability-slotsPage'
import ApprovePage from './pages/ApprovePage'
import RejectPage from './pages/RejectPage'
import UsersPage from './pages/UsersPage'
import AuditLogsPage from './pages/Audit-logsPage'

export default function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')
  
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/logout" element={<LogoutPage />} />
        <Route path="/dashboard" element={<Layout><MePage /></Layout>} />
        <Route path="/appointments" element={<Layout><AppointmentsPage /></Layout>} />
        <Route path="/doctors" element={<Layout><DoctorsPage /></Layout>} />
        <Route path="/availability" element={<Layout><AvailabilityPage /></Layout>} />
        <Route path="/availability-slots" element={<Layout><AvailabilitySlotsPage /></Layout>} />
        <Route path="/approve" element={<Layout><ApprovePage /></Layout>} />
        <Route path="/reject" element={<Layout><RejectPage /></Layout>} />
        <Route path="/admin/users" element={<Layout><UsersPage /></Layout>} />
        <Route path="/admin/audit-logs" element={<Layout><AuditLogsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}