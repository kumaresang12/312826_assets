import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import GuestsPage from './pages/GuestsPage'
import ReservationsPage from './pages/ReservationsPage'
import RoomsPage from './pages/RoomsPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/guests" />} />
        <Route path="/guests" element={<Layout><GuestsPage /></Layout>} />
        <Route path="/reservations" element={<Layout><ReservationsPage /></Layout>} />
        <Route path="/rooms" element={<Layout><RoomsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App