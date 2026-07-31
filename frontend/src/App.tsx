import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ModulesPage from './pages/ModulesPage';
import TeamsPage from './pages/TeamsPage';
import DefectsPage from './pages/DefectsPage';
import ModuleDetailPage from './pages/ModuleDetailPage';
import TeamDetailPage from './pages/TeamDetailPage';
import DefectDetailPage from './pages/DefectDetailPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/modules" element={<Layout><ModulesPage /></Layout>} />
        <Route path="/modules/:id" element={<Layout><ModuleDetailPage /></Layout>} />
        <Route path="/teams" element={<Layout><TeamsPage /></Layout>} />
        <Route path="/teams/:id" element={<Layout><TeamDetailPage /></Layout>} />
        <Route path="/defects" element={<Layout><DefectsPage /></Layout>} />
        <Route path="/defects/:id" element={<Layout><DefectDetailPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;