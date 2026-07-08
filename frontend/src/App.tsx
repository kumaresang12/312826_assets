import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import RestaurantsPage from './pages/RestaurantsPage'
import OffersPage from './pages/OffersPage'
import OrdersPage from './pages/OrdersPage'
import PointsPage from './pages/PointsPage'
import RedeemPage from './pages/RedeemPage'

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')
  
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/restaurants" />} />
        <Route path="/restaurants" element={<Layout><RestaurantsPage /></Layout>} />
        <Route path="/offers" element={<Layout><OffersPage /></Layout>} />
        <Route path="/orders" element={<Layout><OrdersPage /></Layout>} />
        <Route path="/loyalty/points" element={<Layout><PointsPage /></Layout>} />
        <Route path="/loyalty/redeem" element={<Layout><RedeemPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App