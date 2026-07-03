import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import PatientsPage from './pages/PatientsPage'
import MedicationsPage from './pages/MedicationsPage'
import AdministrationsPage from './pages/AdministrationsPage'
import LabResultsPage from './pages/Lab-resultsPage'
import AuditLogsPage from './pages/Audit-logsPage'

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/patients" />} />
          <Route path="/patients" element={<PatientsPage />} />
          <Route path="/medications" element={<MedicationsPage />} />
          <Route path="/administrations" element={<AdministrationsPage />} />
          <Route path="/lab-results" element={<LabResultsPage />} />
          <Route path="/audit" element={<AuditLogsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App