import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ComponentsPage from './pages/ComponentsPage';
import ComponentDetailPage from './pages/ComponentDetailPage';
import TeamMembersPage from './pages/Team-membersPage';
import TeamMemberDetailPage from './pages/TeamMemberDetailPage';
import MigrationTasksPage from './pages/Migration-tasksPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/components" element={<Layout><ComponentsPage /></Layout>} />
        <Route path="/components/:id" element={<Layout><ComponentDetailPage /></Layout>} />
        <Route path="/team" element={<Layout><TeamMembersPage /></Layout>} />
        <Route path="/team/:id" element={<Layout><TeamMemberDetailPage /></Layout>} />
        <Route path="/tasks" element={<Layout><MigrationTasksPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;