import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import ExecutivePage from './pages/ExecutivePage'
import IncidentsPage from './pages/IncidentsPage'
import OperationsPage from './pages/OperationsPage'
import SystemsPage from './pages/SystemsPage'
import RemediationPage from './pages/RemediationPage'
import DashboardPage from './pages/DashboardPage'
import MetricsPage from './pages/MetricsPage'

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<ExecutivePage />} />
          <Route path="/incidents" element={<IncidentsPage />} />
          <Route path="/incidents/:id" element={<DashboardPage />} />
          <Route path="/operations" element={<OperationsPage />} />
          <Route path="/systems" element={<SystemsPage />} />
          <Route path="/systems/:id" element={<MetricsPage />} />
          <Route path="/remediation/:id" element={<RemediationPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App