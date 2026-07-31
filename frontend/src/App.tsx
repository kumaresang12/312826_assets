import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import PhasesPage from './pages/PhasesPage';
import FeaturesPage from './pages/FeaturesPage';
import QualityMetricsPage from './pages/Quality-metricsPage';
import FeatureDetailPage from './pages/SummaryPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/phases" element={<Layout><PhasesPage /></Layout>} />
        <Route path="/features" element={<Layout><FeaturesPage /></Layout>} />
        <Route path="/features/:id" element={<Layout><FeatureDetailPage /></Layout>} />
        <Route path="/quality-metrics" element={<Layout><QualityMetricsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;