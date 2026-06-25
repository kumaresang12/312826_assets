import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import MigrationWavesPage from './pages/Migration-wavesPage';
import MigrationWaveDetailPage from './pages/SummaryPage';
import ComponentsPage from './pages/ComponentsPage';
import DefectsPage from './pages/DefectsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/migration-waves" element={<Layout><MigrationWavesPage /></Layout>} />
        <Route path="/migration-waves/:id" element={<Layout><MigrationWaveDetailPage /></Layout>} />
        <Route path="/components" element={<Layout><ComponentsPage /></Layout>} />
        <Route path="/defects" element={<Layout><DefectsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;