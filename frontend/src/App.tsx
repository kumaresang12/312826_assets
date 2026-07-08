import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import ServicesPage from './pages/ServicesPage'
import ServiceDetailPage from './pages/ServiceDetailPage'
import EndpointsPage from './pages/EndpointsPage'
import EndpointDetailPage from './pages/EndpointDetailPage'
import TestResultsPage from './pages/TestResultsPage'

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/services" element={<Layout><ServicesPage /></Layout>} />
        <Route path="/services/:id" element={<Layout><ServiceDetailPage /></Layout>} />
        <Route path="/endpoints" element={<Layout><EndpointsPage /></Layout>} />
        <Route path="/endpoints/:id" element={<Layout><EndpointDetailPage /></Layout>} />
        <Route path="/test-results" element={<Layout><TestResultsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App