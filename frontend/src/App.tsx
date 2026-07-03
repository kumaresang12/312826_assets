import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import PhasesPage from './pages/PhasesPage';
import ComponentsPage from './pages/ComponentsPage';
import TeamMembersPage from './pages/TeamMembersPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/phases" element={<PhasesPage />} />
          <Route path="/components" element={<ComponentsPage />} />
          <Route path="/team" element={<TeamMembersPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;