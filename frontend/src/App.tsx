import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import RoutesPage from './pages/RoutesPage';
import RouteDetailPage from './pages/RouteDetailPage';
import StoresPage from './pages/StoresPage';
import StoreDetailPage from './pages/StoreDetailPage';
import VisitsPage from './pages/VisitsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/routes" element={<Layout><RoutesPage /></Layout>} />
        <Route path="/routes/:id" element={<Layout><RouteDetailPage /></Layout>} />
        <Route path="/stores" element={<Layout><StoresPage /></Layout>} />
        <Route path="/stores/:id" element={<Layout><StoreDetailPage /></Layout>} />
        <Route path="/visits" element={<Layout><VisitsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;