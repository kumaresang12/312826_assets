import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import TasksPage from './pages/TasksPage';
import TaskDetailPage from './pages/TaskDetailPage';
import TeamMembersPage from './pages/Team-membersPage';
import IssuesPage from './pages/IssuesPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/tasks" element={<Layout><TasksPage /></Layout>} />
        <Route path="/tasks/:id" element={<Layout><TaskDetailPage /></Layout>} />
        <Route path="/team" element={<Layout><TeamMembersPage /></Layout>} />
        <Route path="/issues" element={<Layout><IssuesPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;