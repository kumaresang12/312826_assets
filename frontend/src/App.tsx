import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import IncidentsPage from './pages/IncidentsPage'
import RemediationActionsPage from './pages/Remediation-actionsPage'
import SapSystemsPage from './pages/Sap-systemsPage'
import { BASE } from './api-client'

function App() {
  const basename = BASE.replace(window.location.origin, '')
  
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/incidents" element={<IncidentsPage />} />
          <Route path="/systems" element={<SapSystemsPage />} />
          <Route path="/remediation" element={<RemediationActionsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App