import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import WavesPage from './pages/WavesPage';
import ComponentsPage from './pages/ComponentsPage';
import TestSuitesPage from './pages/Test-suitesPage';
import TestRunsPage from './pages/Test-runsPage';
import DefectsPage from './pages/DefectsPage';
import MetricsPage from './pages/MetricsPage';
import TeamMembersPage from './pages/Team-membersPage';
import RollbacksPage from './pages/RollbacksPage';
import BudgetItemsPage from './pages/Budget-itemsPage';
import ValidationGatesPage from './pages/ValidationGatesPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/waves" element={<Layout><WavesPage /></Layout>} />
        <Route path="/waves/:id" element={<Layout><WavesPage /></Layout>} />
        <Route path="/components" element={<Layout><ComponentsPage /></Layout>} />
        <Route path="/components/:id" element={<Layout><ComponentsPage /></Layout>} />
        <Route path="/testing" element={<Layout><TestSuitesPage /></Layout>} />
        <Route path="/testing/:id" element={<Layout><TestSuitesPage /></Layout>} />
        <Route path="/test-runs" element={<Layout><TestRunsPage /></Layout>} />
        <Route path="/defects" element={<Layout><DefectsPage /></Layout>} />
        <Route path="/defects/:id" element={<Layout><DefectsPage /></Layout>} />
        <Route path="/metrics" element={<Layout><MetricsPage /></Layout>} />
        <Route path="/team" element={<Layout><TeamMembersPage /></Layout>} />
        <Route path="/team/:id" element={<Layout><TeamMembersPage /></Layout>} />
        <Route path="/rollbacks" element={<Layout><RollbacksPage /></Layout>} />
        <Route path="/budget" element={<Layout><BudgetItemsPage /></Layout>} />
        <Route path="/gates" element={<Layout><ValidationGatesPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;