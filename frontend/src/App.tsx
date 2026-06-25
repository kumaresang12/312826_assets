import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import RestaurantsPage from './pages/RestaurantsPage';
import MenuItemsPage from './pages/Menu-itemsPage';
import OrdersPage from './pages/OrdersPage';
import DeliveryPartnersPage from './pages/Delivery-partnersPage';
import RestaurantDetailPage from './pages/RestaurantDetailPage';
import OrderDetailPage from './pages/OrderDetailPage';
import DeliveryPartnerDetailPage from './pages/DeliveryPartnerDetailPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/orders" element={<Layout><OrdersPage /></Layout>} />
        <Route path="/orders/:id" element={<Layout><OrderDetailPage /></Layout>} />
        <Route path="/restaurants" element={<Layout><RestaurantsPage /></Layout>} />
        <Route path="/restaurants/:id" element={<Layout><RestaurantDetailPage /></Layout>} />
        <Route path="/menu-items" element={<Layout><MenuItemsPage /></Layout>} />
        <Route path="/delivery-partners" element={<Layout><DeliveryPartnersPage /></Layout>} />
        <Route path="/delivery-partners/:id" element={<Layout><DeliveryPartnerDetailPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;