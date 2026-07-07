import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import PatientsPage from './pages/PatientsPage'
import EncountersPage from './pages/EncountersPage'
import OrdersPage from './pages/OrdersPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/patients" />} />
        <Route path="/patients" element={<Layout><PatientsPage /></Layout>} />
        <Route path="/encounters" element={<Layout><EncountersPage /></Layout>} />
        <Route path="/orders" element={<Layout><OrdersPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App