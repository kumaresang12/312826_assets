import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ComponentsPage from './pages/ComponentsPage';
import ComponentDetailPage from './pages/ComponentDetailPage';
import MetricsPage from './pages/MetricsPage';
import QualityGatesPage from './pages/Quality-gatesPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/components" element={<Layout><ComponentsPage /></Layout>} />
        <Route path="/components/:id" element={<Layout><ComponentDetailPage /></Layout>} />
        <Route path="/metrics" element={<Layout><MetricsPage /></Layout>} />
        <Route path="/quality-gates" element={<Layout><QualityGatesPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;