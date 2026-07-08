import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import ServicesPage from './pages/ServicesPage'
import MilestonesPage from './pages/MilestonesPage'
import DeploymentsPage from './pages/DeploymentsPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/milestones" element={<MilestonesPage />} />
          <Route path="/deployments" element={<DeploymentsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App