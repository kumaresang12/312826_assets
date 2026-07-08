import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { BASE } from './api-client'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import ServicesPage from './pages/ServicesPage'
import ServiceDetailPage from './pages/ServiceDetailPage'
import ParallelRunsPage from './pages/ParallelRunsPage'
import ParallelRunDetailPage from './pages/ParallelRunDetailPage'
import DefectsPage from './pages/DefectsPage'

const basename = BASE

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/*" element={
          <Layout>
            <Routes>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/services/:id" element={<ServiceDetailPage />} />
              <Route path="/parallel-runs" element={<ParallelRunsPage />} />
              <Route path="/parallel-runs/:id" element={<ParallelRunDetailPage />} />
              <Route path="/defects" element={<DefectsPage />} />
            </Routes>
          </Layout>
        } />
      </Routes>
    </BrowserRouter>
  )
}

export default App