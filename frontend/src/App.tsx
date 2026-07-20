import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import PatientsPage from './pages/PatientsPage'
import AppointmentsPage from './pages/AppointmentsPage'
import InvoicesPage from './pages/InvoicesPage'
import MedicationsPage from './pages/MedicationsPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/patients" />} />
        <Route path="/patients" element={<Layout><PatientsPage /></Layout>} />
        <Route path="/appointments" element={<Layout><AppointmentsPage /></Layout>} />
        <Route path="/billing" element={<Layout><InvoicesPage /></Layout>} />
        <Route path="/pharmacy" element={<Layout><MedicationsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App