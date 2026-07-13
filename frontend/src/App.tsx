import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import GuestsPage from './pages/GuestsPage'
import ReservationsPage from './pages/ReservationsPage'
import BillingAccountsPage from './pages/Billing-accountsPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/guests" />} />
          <Route path="/guests" element={<GuestsPage />} />
          <Route path="/reservations" element={<ReservationsPage />} />
          <Route path="/billing" element={<BillingAccountsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App