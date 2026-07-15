import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import PatientsPage from './pages/PatientsPage'
import AppointmentsPage from './pages/AppointmentsPage'
import DoctorsPage from './pages/DoctorsPage'
import AdmissionsPage from './pages/AdmissionsPage'
import BedsPage from './pages/BedsPage'
import PrescriptionsPage from './pages/PrescriptionsPage'
import { BASE } from './api-client'

const basename = BASE

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/patients" />} />
          <Route path="/patients" element={<PatientsPage />} />
          <Route path="/appointments" element={<AppointmentsPage />} />
          <Route path="/doctors" element={<DoctorsPage />} />
          <Route path="/admissions" element={<AdmissionsPage />} />
          <Route path="/beds" element={<BedsPage />} />
          <Route path="/prescriptions" element={<PrescriptionsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App