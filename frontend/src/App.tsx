import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import PatientsPage from './pages/PatientsPage'
import ClinicalNotesPage from './pages/ClinicalNotesPage'
import ProvidersPage from './pages/ProvidersPage'

export default function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/patients" element={<PatientsPage />} />
          <Route path="/clinical-notes" element={<ClinicalNotesPage />} />
          <Route path="/providers" element={<ProvidersPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}