import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import WavesPage from './pages/WavesPage';
import ComponentsPage from './pages/ComponentsPage';
import QualityGatesPage from './pages/Quality-gatesPage';
import TeamMembersPage from './pages/Team-membersPage';
import DefectsPage from './pages/DefectsPage';
import PerformanceMetricsPage from './pages/Performance-metricsPage';
import TestResultsPage from './pages/Test-resultsPage';
import RollbacksPage from './pages/RollbacksPage';
import BudgetAllocationsPage from './pages/Budget-allocationsPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/waves" element={<Layout><WavesPage /></Layout>} />
        <Route path="/components" element={<Layout><ComponentsPage /></Layout>} />
        <Route path="/quality-gates" element={<Layout><QualityGatesPage /></Layout>} />
        <Route path="/team" element={<Layout><TeamMembersPage /></Layout>} />
        <Route path="/defects" element={<Layout><DefectsPage /></Layout>} />
        <Route path="/performance" element={<Layout><PerformanceMetricsPage /></Layout>} />
        <Route path="/test-results" element={<Layout><TestResultsPage /></Layout>} />
        <Route path="/rollbacks" element={<Layout><RollbacksPage /></Layout>} />
        <Route path="/budget" element={<Layout><BudgetAllocationsPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;