import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import PatientsPage from './pages/PatientsPage'
import ObservationsPage from './pages/ObservationsPage'
import MedicationOrdersPage from './pages/MedicationOrdersPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/patients" />} />
          <Route path="/patients" element={<PatientsPage />} />
          <Route path="/observations" element={<ObservationsPage />} />
          <Route path="/medication-orders" element={<MedicationOrdersPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}