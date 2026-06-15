import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import UsersPage from './pages/UsersPage';
import TeamsPage from './pages/TeamsPage';
import MembersPage from './pages/MembersPage';
import ProjectsPage from './pages/ProjectsPage';
import TasksPage from './pages/TasksPage';
import TaskDetailPage from './pages/TaskDetailPage';
import CommentsPage from './pages/CommentsPage';
import AttachmentsPage from './pages/AttachmentsPage';
import MarketplacePage from './pages/MarketplacePage';
import MarketplaceDetailPage from './pages/MarketplaceDetailPage';
import NotificationsPage from './pages/NotificationsPage';
import SettingsPage from './pages/SettingsPage';
import MyWorklistPage from './pages/MyWorklistPage';
import TeamWorklistPage from './pages/TeamWorklistPage';
import ProjectWorklistPage from './pages/ProjectWorklistPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/worklist" element={<Layout><MyWorklistPage /></Layout>} />
        <Route path="/worklist/team/:teamId" element={<Layout><TeamWorklistPage /></Layout>} />
        <Route path="/worklist/project/:projectId" element={<Layout><ProjectWorklistPage /></Layout>} />
        <Route path="/tasks" element={<Layout><TasksPage /></Layout>} />
        <Route path="/tasks/:taskId" element={<Layout><TaskDetailPage /></Layout>} />
        <Route path="/tasks/:taskId/comments" element={<Layout><CommentsPage /></Layout>} />
        <Route path="/tasks/:taskId/attachments" element={<Layout><AttachmentsPage /></Layout>} />
        <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
        <Route path="/teams" element={<Layout><TeamsPage /></Layout>} />
        <Route path="/teams/:teamId" element={<Layout><MembersPage /></Layout>} />
        <Route path="/users" element={<Layout><UsersPage /></Layout>} />
        <Route path="/marketplace" element={<Layout><MarketplacePage /></Layout>} />
        <Route path="/marketplace/:itemId" element={<Layout><MarketplaceDetailPage /></Layout>} />
        <Route path="/notifications" element={<Layout><NotificationsPage /></Layout>} />
        <Route path="/settings" element={<Layout><SettingsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;