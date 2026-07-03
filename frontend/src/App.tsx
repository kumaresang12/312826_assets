import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import StudentsPage from './pages/StudentsPage'
import AttendancePage from './pages/AttendancePage'
import DisputesPage from './pages/DisputesPage'
import NotificationPreferencesPage from './pages/NotificationPreferencesPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/students" />} />
          <Route path="/students" element={<StudentsPage />} />
          <Route path="/attendance" element={<AttendancePage />} />
          <Route path="/disputes" element={<DisputesPage />} />
          <Route path="/preferences" element={<NotificationPreferencesPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}