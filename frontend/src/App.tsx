import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import VehiclesPage from './pages/VehiclesPage'
import DriversPage from './pages/DriversPage'
import RoutesPage from './pages/RoutesPage'
import MaintenancePage from './pages/MaintenancePage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/vehicles" />} />
        <Route path="/*" element={
          <Layout>
            <Routes>
              <Route path="/vehicles" element={<VehiclesPage />} />
              <Route path="/drivers" element={<DriversPage />} />
              <Route path="/routes" element={<RoutesPage />} />
              <Route path="/maintenance" element={<MaintenancePage />} />
            </Routes>
          </Layout>
        } />
      </Routes>
    </BrowserRouter>
  )
}

export default App