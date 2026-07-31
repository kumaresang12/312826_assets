import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import RouteTemplatesPage from './pages/Route-templatesPage';
import StopsPage from './pages/StopsPage';
import VehiclesPage from './pages/VehiclesPage';
import DriversPage from './pages/DriversPage';
import RouteInstancesPage from './pages/Route-instancesPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/routes" element={<Layout><RouteInstancesPage /></Layout>} />
        <Route path="/templates" element={<Layout><RouteTemplatesPage /></Layout>} />
        <Route path="/vehicles" element={<Layout><VehiclesPage /></Layout>} />
        <Route path="/drivers" element={<Layout><DriversPage /></Layout>} />
        <Route path="/stops" element={<Layout><StopsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;