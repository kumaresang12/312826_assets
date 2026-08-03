import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import RoutesPage from './pages/RoutesPage';
import OrdersPage from './pages/OrdersPage';
import FleetPage from './pages/FleetPage';
import './App.css';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/routes" />} />
          <Route path="/routes" element={<RoutesPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/fleet" element={<FleetPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;