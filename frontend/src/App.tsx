import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import ProductsPage from './pages/ProductsPage';
import SellersPage from './pages/SellersPage';
import OrdersPage from './pages/OrdersPage';
import StoresPage from './pages/StoresPage';
import './App.css';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/products" />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/sellers" element={<SellersPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/stores" element={<StoresPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;