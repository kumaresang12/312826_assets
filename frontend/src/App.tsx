import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import OrdersPage from './pages/OrdersPage';
import RestaurantsPage from './pages/RestaurantsPage';
import SubscriptionsPage from './pages/SubscriptionsPage';
import ClustersPage from './pages/Office-clustersPage';
import TimeSlotsPage from './pages/Time-slotsPage';
import MenuItemsPage from './pages/Menu-itemsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/orders" element={<Layout><OrdersPage /></Layout>} />
        <Route path="/restaurants" element={<Layout><RestaurantsPage /></Layout>} />
        <Route path="/subscriptions" element={<Layout><SubscriptionsPage /></Layout>} />
        <Route path="/clusters" element={<Layout><ClustersPage /></Layout>} />
        <Route path="/time-slots" element={<Layout><TimeSlotsPage /></Layout>} />
        <Route path="/menu-items" element={<Layout><MenuItemsPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;