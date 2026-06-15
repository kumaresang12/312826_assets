import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import UsersPage from './pages/UsersPage';
import TeamsPage from './pages/TeamsPage';
import MembersPage from './pages/MembersPage';
import ProjectsPage from './pages/ProjectsPage';
import TasksPage from './pages/TasksPage';
import AssignmentsPage from './pages/AssignmentsPage';
import CommentsPage from './pages/CommentsPage';
import AttachmentsPage from './pages/AttachmentsPage';
import WatchersPage from './pages/WatchersPage';
import DependenciesPage from './pages/DependenciesPage';
import ActivityPage from './pages/ActivityPage';
import MyTasksPage from './pages/My-tasksPage';
import MarketplacePage from './pages/MarketplacePage';
import NotificationsPage from './pages/NotificationsPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/worklist/my-tasks" element={<Layout><MyTasksPage /></Layout>} />
        <Route path="/worklist/team" element={<Layout><MyTasksPage /></Layout>} />
        <Route path="/worklist/project" element={<Layout><MyTasksPage /></Layout>} />
        <Route path="/tasks" element={<Layout><TasksPage /></Layout>} />
        <Route path="/tasks/:id" element={<Layout><AssignmentsPage /></Layout>} />
        <Route path="/tasks/:id/comments" element={<Layout><CommentsPage /></Layout>} />
        <Route path="/tasks/:id/attachments" element={<Layout><AttachmentsPage /></Layout>} />
        <Route path="/tasks/:id/watchers" element={<Layout><WatchersPage /></Layout>} />
        <Route path="/tasks/:id/dependencies" element={<Layout><DependenciesPage /></Layout>} />
        <Route path="/tasks/:id/activity" element={<Layout><ActivityPage /></Layout>} />
        <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
        <Route path="/projects/:id" element={<Layout><ProjectsPage /></Layout>} />
        <Route path="/teams" element={<Layout><TeamsPage /></Layout>} />
        <Route path="/teams/:id" element={<Layout><MembersPage /></Layout>} />
        <Route path="/users" element={<Layout><UsersPage /></Layout>} />
        <Route path="/users/:id" element={<Layout><UsersPage /></Layout>} />
        <Route path="/marketplace" element={<Layout><MarketplacePage /></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><MarketplacePage /></Layout>} />
        <Route path="/notifications" element={<Layout><NotificationsPage /></Layout>} />
        <Route path="/settings" element={<Layout><DashboardPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;