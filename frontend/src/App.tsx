import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import InventoryItemsPage from './pages/InventoryItemsPage';
import PurchaseRequestsPage from './pages/PurchaseRequestsPage';
import WarehouseReceiptsPage from './pages/WarehouseReceiptsPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/inventory" element={<InventoryItemsPage />} />
          <Route path="/purchase-requests" element={<PurchaseRequestsPage />} />
          <Route path="/warehouse-receipts" element={<WarehouseReceiptsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;