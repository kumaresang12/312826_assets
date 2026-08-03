import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import WavesPage from './pages/WavesPage';
import DefectsPage from './pages/DefectsPage';
import MetricsPage from './pages/MetricsPage';
import WaveDetailPage from './pages/WaveDetailPage';
import DefectDetailPage from './pages/DefectDetailPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/waves" element={<Layout><WavesPage /></Layout>} />
        <Route path="/waves/:id" element={<Layout><WaveDetailPage /></Layout>} />
        <Route path="/defects" element={<Layout><DefectsPage /></Layout>} />
        <Route path="/defects/:id" element={<Layout><DefectDetailPage /></Layout>} />
        <Route path="/metrics" element={<Layout><MetricsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;