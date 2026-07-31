import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import PhasesPage from './pages/PhasesPage';
import ComponentsPage from './pages/ComponentsPage';
import RisksPage from './pages/RisksPage';
import PhaseDetailPage from './pages/PhaseDetailPage';
import ComponentDetailPage from './pages/ComponentDetailPage';
import RiskDetailPage from './pages/RiskDetailPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/phases" element={<Layout><PhasesPage /></Layout>} />
        <Route path="/phases/:id" element={<Layout><PhaseDetailPage /></Layout>} />
        <Route path="/components" element={<Layout><ComponentsPage /></Layout>} />
        <Route path="/components/:id" element={<Layout><ComponentDetailPage /></Layout>} />
        <Route path="/risks" element={<Layout><RisksPage /></Layout>} />
        <Route path="/risks/:id" element={<Layout><RiskDetailPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;