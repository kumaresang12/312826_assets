import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import BookingsPage from './pages/BookingsPage'
import DriversPage from './pages/DriversPage'
import VehiclesPage from './pages/VehiclesPage'
import AssignmentsPage from './pages/AssignmentsPage'
import { BASE } from './api-client'

function App() {
  const basename = BASE

  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/bookings" element={<Layout><BookingsPage /></Layout>} />
        <Route path="/drivers" element={<Layout><DriversPage /></Layout>} />
        <Route path="/vehicles" element={<Layout><VehiclesPage /></Layout>} />
        <Route path="/assignments" element={<Layout><AssignmentsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App