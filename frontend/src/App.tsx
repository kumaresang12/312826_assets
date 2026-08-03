import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ProductsPage from './pages/ProductsPage';
import OrdersPage from './pages/OrdersPage';
import OrderDetailPage from './pages/CancelPage';
import ProductDetailPage from './pages/ItemsPage';
import InventoryPage from './pages/InventoryPage';
import CheckAtpPage from './pages/Check-atpPage';
import ReservationsPage from './pages/ReservationsPage';
import ReservationDetailPage from './pages/ConfirmPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/orders" element={<Layout><OrdersPage /></Layout>} />
        <Route path="/orders/:id" element={<Layout><OrderDetailPage /></Layout>} />
        <Route path="/products" element={<Layout><ProductsPage /></Layout>} />
        <Route path="/products/:id" element={<Layout><ProductDetailPage /></Layout>} />
        <Route path="/inventory" element={<Layout><InventoryPage /></Layout>} />
        <Route path="/inventory/check-atp" element={<Layout><CheckAtpPage /></Layout>} />
        <Route path="/reservations" element={<Layout><ReservationsPage /></Layout>} />
        <Route path="/reservations/:id" element={<Layout><ReservationDetailPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;