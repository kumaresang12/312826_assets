import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import OrdersPage from './pages/OrdersPage';
import OrderDetailPage from './pages/Assign-riderPage';
import MenuPage from './pages/Menu-itemsPage';
import MenuItemDetailPage from './pages/AvailabilityPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/orders" replace />} />
        <Route path="/orders" element={<Layout><OrdersPage /></Layout>} />
        <Route path="/orders/:id" element={<Layout><OrderDetailPage /></Layout>} />
        <Route path="/menu" element={<Layout><MenuPage /></Layout>} />
        <Route path="/menu/:id" element={<Layout><MenuItemDetailPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;