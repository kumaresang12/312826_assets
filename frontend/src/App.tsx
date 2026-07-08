import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import LogoutPage from './pages/LogoutPage'
import ResetPasswordPage from './pages/Reset-passwordPage'
import DashboardPage from './pages/DashboardPage'
import GradesPage from './pages/GradesPage'
import TranscriptPage from './pages/TranscriptPage'
import DownloadPage from './pages/DownloadPage'
import StudentsPage from './pages/StudentsPage'
import UploadsPage from './pages/UploadsPage'
import PublishPage from './pages/PublishPage'
import PublicationHistoryPage from './pages/Publication-historyPage'
import './App.css'

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/logout" element={<LogoutPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/grades" element={<Layout><GradesPage /></Layout>} />
        <Route path="/transcript" element={<Layout><TranscriptPage /></Layout>} />
        <Route path="/download" element={<Layout><DownloadPage /></Layout>} />
        <Route path="/admin/students" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/admin/uploads" element={<Layout><UploadsPage /></Layout>} />
        <Route path="/admin/publish" element={<Layout><PublishPage /></Layout>} />
        <Route path="/admin/reports" element={<Layout><PublicationHistoryPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App