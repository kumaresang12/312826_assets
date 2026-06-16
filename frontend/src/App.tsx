import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import PatientsPage from './pages/PatientsPage'
import PatientDetailPage from './pages/Verify-eligibilityPage'
import ClaimsPage from './pages/ClaimsPage'
import ClaimDetailPage from './pages/SubmitPage'
import PaymentsPage from './pages/PaymentsPage'
import DenialsPage from './pages/DenialsPage'
import AuditLogsPage from './pages/Audit-logsPage'
const basename = import.meta.env.BASE_URL.replace(/\/$/, '')
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/patients" element={<Layout><PatientsPage /></Layout>} />
        <Route path="/patients/:id" element={<Layout><PatientDetailPage /></Layout>} />
        <Route path="/claims" element={<Layout><ClaimsPage /></Layout>} />
        <Route path="/claims/:id" element={<Layout><ClaimDetailPage /></Layout>} />
        <Route path="/payments" element={<Layout><PaymentsPage /></Layout>} />
        <Route path="/denials" element={<Layout><DenialsPage /></Layout>} />
        <Route path="/audit-logs" element={<Layout><AuditLogsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}
export default App