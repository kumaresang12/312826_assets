import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import RestaurantsPage from './pages/RestaurantsPage'
import RestaurantDetailPage from './pages/RestaurantDetailPage'
import OrdersPage from './pages/OrdersPage'
import OrderDetailPage from './pages/OrderDetailPage'
import DeliveryPartnersPage from './pages/DeliveryPartnersPage'
import DeliveryPartnerDetailPage from './pages/DeliveryPartnerDetailPage'
import HubsPage from './pages/HubsPage'
import HubDetailPage from './pages/HubDetailPage'
import { BASE } from './api-client'

const basename = BASE

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/restaurants" element={<Layout><RestaurantsPage /></Layout>} />
        <Route path="/restaurants/:id" element={<Layout><RestaurantDetailPage /></Layout>} />
        <Route path="/orders" element={<Layout><OrdersPage /></Layout>} />
        <Route path="/orders/:id" element={<Layout><OrderDetailPage /></Layout>} />
        <Route path="/delivery-partners" element={<Layout><DeliveryPartnersPage /></Layout>} />
        <Route path="/delivery-partners/:id" element={<Layout><DeliveryPartnerDetailPage /></Layout>} />
        <Route path="/hubs" element={<Layout><HubsPage /></Layout>} />
        <Route path="/hubs/:id" element={<Layout><HubDetailPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App