import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import AuditLogsPage from './pages/Audit-logsPage'
import IncidentsPage from './pages/IncidentsPage'
import ComplianceChecksPage from './pages/Compliance-checksPage'
import { BASE } from './api-client'

function App() {
  const basename = BASE;

  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/audit-logs" element={<Layout><AuditLogsPage /></Layout>} />
        <Route path="/incidents" element={<Layout><IncidentsPage /></Layout>} />
        <Route path="/compliance-checks" element={<Layout><ComplianceChecksPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App