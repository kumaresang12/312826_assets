import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import BookingsPage from './pages/BookingsPage'
import BookingDetailPage from './pages/BookingDetailPage'
import CustomersPage from './pages/CustomersPage'
import CustomerDetailPage from './pages/CustomerDetailPage'
import PricingRulesPage from './pages/PricingRulesPage'
import EstimatePage from './pages/EstimatePage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/bookings" />} />
        <Route path="/bookings" element={<Layout><BookingsPage /></Layout>} />
        <Route path="/bookings/:id" element={<Layout><BookingDetailPage /></Layout>} />
        <Route path="/customers" element={<Layout><CustomersPage /></Layout>} />
        <Route path="/customers/:id" element={<Layout><CustomerDetailPage /></Layout>} />
        <Route path="/pricing" element={<Layout><PricingRulesPage /></Layout>} />
        <Route path="/estimate" element={<Layout><EstimatePage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App