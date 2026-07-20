import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import RoomsPage from './pages/RoomsPage'
import BookingsPage from './pages/BookingsPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><Navigate to="/rooms" /></Layout>} />
        <Route path="/rooms" element={<Layout><RoomsPage /></Layout>} />
        <Route path="/bookings" element={<Layout><BookingsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App