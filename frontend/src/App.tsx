import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import ResetRequestsPage from './pages/Reset-requestsPage'
import TicketsPage from './pages/TicketsPage'
import AuditLogsPage from './pages/Audit-logsPage'
import RiskAssessmentsPage from './pages/Risk-assessmentsPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/reset-requests" replace />} />
          <Route path="/reset-requests" element={<ResetRequestsPage />} />
          <Route path="/tickets" element={<TicketsPage />} />
          <Route path="/audit-logs" element={<AuditLogsPage />} />
          <Route path="/risk-assessments" element={<RiskAssessmentsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App