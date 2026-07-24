import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import PatientsPage from './pages/PatientsPage'
import AppointmentsPage from './pages/AppointmentsPage'
import MedicalRecordsPage from './pages/MedicalRecordsPage'
import PatientDetailPage from './pages/PatientDetailPage'
import AppointmentDetailPage from './pages/AppointmentDetailPage'
import MedicalRecordDetailPage from './pages/MedicalRecordDetailPage'

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  const basename = BASE

  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/patients" />} />
        <Route path="/patients" element={<Layout><PatientsPage /></Layout>} />
        <Route path="/patients/:id" element={<Layout><PatientDetailPage /></Layout>} />
        <Route path="/appointments" element={<Layout><AppointmentsPage /></Layout>} />
        <Route path="/appointments/:id" element={<Layout><AppointmentDetailPage /></Layout>} />
        <Route path="/medical-records" element={<Layout><MedicalRecordsPage /></Layout>} />
        <Route path="/medical-records/:id" element={<Layout><MedicalRecordDetailPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App