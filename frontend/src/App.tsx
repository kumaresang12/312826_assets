import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import PatientsPage from './pages/PatientsPage'
import MedicationsPage from './pages/MedicationsPage'
import VitalSignsPage from './pages/VitalSignsPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/patients" />} />
          <Route path="/patients" element={<PatientsPage />} />
          <Route path="/medications" element={<MedicationsPage />} />
          <Route path="/vital-signs" element={<VitalSignsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App