import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import PatientsPage from './pages/PatientsPage'
import AdmissionsPage from './pages/AdmissionsPage'
import AssessmentsPage from './pages/AssessmentsPage'
import DischargePlansPage from './pages/Discharge-plansPage'
import VerifyPage from './pages/VerifyPage'
import './App.css'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/patients" />} />
          <Route path="/patients" element={<PatientsPage />} />
          <Route path="/patients/:id/verify" element={<VerifyPage />} />
          <Route path="/admissions" element={<AdmissionsPage />} />
          <Route path="/assessments" element={<AssessmentsPage />} />
          <Route path="/discharge-plans" element={<DischargePlansPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App