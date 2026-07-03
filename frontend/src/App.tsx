import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import OrdersPage from './pages/OrdersPage'
import VendorsPage from './pages/VendorsPage'
import DeliveriesPage from './pages/DeliveriesPage'

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/orders" />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/vendors" element={<VendorsPage />} />
          <Route path="/deliveries" element={<DeliveriesPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App