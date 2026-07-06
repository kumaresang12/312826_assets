import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import VehiclesPage from './pages/VehiclesPage'
import DriversPage from './pages/DriversPage'
import DeliveriesPage from './pages/DeliveriesPage'
import TrackingPage from './pages/TrackingPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/vehicles" />} />
          <Route path="/vehicles" element={<VehiclesPage />} />
          <Route path="/drivers" element={<DriversPage />} />
          <Route path="/deliveries" element={<DeliveriesPage />} />
          <Route path="/tracking" element={<TrackingPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App