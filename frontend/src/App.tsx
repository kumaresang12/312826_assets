import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ModulesPage from './pages/ModulesPage';
import ModuleDetailPage from './pages/ModuleDetailPage';
import TeamMembersPage from './pages/TeamMembersPage';
import TeamMemberDetailPage from './pages/TeamMemberDetailPage';
import RisksPage from './pages/RisksPage';
import RiskDetailPage from './pages/RiskDetailPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/modules" element={<Layout><ModulesPage /></Layout>} />
        <Route path="/modules/:id" element={<Layout><ModuleDetailPage /></Layout>} />
        <Route path="/team" element={<Layout><TeamMembersPage /></Layout>} />
        <Route path="/team/:id" element={<Layout><TeamMemberDetailPage /></Layout>} />
        <Route path="/risks" element={<Layout><RisksPage /></Layout>} />
        <Route path="/risks/:id" element={<Layout><RiskDetailPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;