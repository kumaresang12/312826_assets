import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import CustomersPage from './pages/CustomersPage'
import SendOtpPage from './pages/Send-otpPage'
import VerifyOtpPage from './pages/Verify-otpPage'
import ExportPage from './pages/ExportPage'
import VerifyEmailPage from './pages/Verify-emailPage'
import ConsentsPage from './pages/ConsentsPage'
import LogsPage from './pages/LogsPage'

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/customers" />} />
        <Route path="/send-otp" element={<Layout><SendOtpPage /></Layout>} />
        <Route path="/verify-otp" element={<Layout><VerifyOtpPage /></Layout>} />
        <Route path="/customers" element={<Layout><CustomersPage /></Layout>} />
        <Route path="/customers/:id" element={<Layout><ExportPage /></Layout>} />
        <Route path="/verify-email" element={<Layout><VerifyEmailPage /></Layout>} />
        <Route path="/consents" element={<Layout><ConsentsPage /></Layout>} />
        <Route path="/logs" element={<Layout><LogsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App