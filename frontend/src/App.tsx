import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ShipmentsPage from './pages/ShipmentsPage';
import ShipmentDetailPage from './pages/ShipmentDetailPage';
import CarriersPage from './pages/CarriersPage';
import CarrierDetailPage from './pages/CarrierDetailPage';
import './App.css';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/shipments" element={<Layout><ShipmentsPage /></Layout>} />
        <Route path="/shipments/:id" element={<Layout><ShipmentDetailPage /></Layout>} />
        <Route path="/carriers" element={<Layout><CarriersPage /></Layout>} />
        <Route path="/carriers/:id" element={<Layout><CarrierDetailPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;