import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import UsersPage from './pages/UsersPage';
import TeamsPage from './pages/TeamsPage';
import MembersPage from './pages/MembersPage';
import ProjectsPage from './pages/ProjectsPage';
import TasksPage from './pages/TasksPage';
import BulkPage from './pages/BulkPage';
import AssignmentsPage from './pages/AssignmentsPage';
import CommentsPage from './pages/CommentsPage';
import AttachmentsPage from './pages/AttachmentsPage';
import WatchersPage from './pages/WatchersPage';
import DependenciesPage from './pages/DependenciesPage';
import ActivityPage from './pages/ActivityPage';
import MyTasksPage from './pages/MyTasksPage';
import TeamPage from './pages/TeamPage';
import ProjectPage from './pages/ProjectPage';
import RecentActivityPage from './pages/RecentActivityPage';
import NotificationsPage from './pages/NotificationsPage';
import ReadPage from './pages/ReadPage';
import MarkAllReadPage from './pages/MarkAllReadPage';
import ItemsPage from './pages/ItemsPage';
import EmailPage from './pages/EmailPage';
import ArchiveTasksPage from './pages/ArchiveTasksPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/users" element={<Layout><UsersPage /></Layout>} />
        <Route path="/teams" element={<Layout><TeamsPage /></Layout>} />
        <Route path="/teams/:teamId/members" element={<Layout><MembersPage /></Layout>} />
        <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
        <Route path="/projects/:projectId" element={<Layout><ProjectPage /></Layout>} />
        <Route path="/tasks" element={<Layout><TasksPage /></Layout>} />
        <Route path="/tasks/:taskId" element={<Layout><ActivityPage /></Layout>} />
        <Route path="/tasks/bulk" element={<Layout><BulkPage /></Layout>} />
        <Route path="/tasks/:taskId/assignments" element={<Layout><AssignmentsPage /></Layout>} />
        <Route path="/tasks/:taskId/comments" element={<Layout><CommentsPage /></Layout>} />
        <Route path="/tasks/:taskId/attachments" element={<Layout><AttachmentsPage /></Layout>} />
        <Route path="/tasks/:taskId/watchers" element={<Layout><WatchersPage /></Layout>} />
        <Route path="/tasks/:taskId/dependencies" element={<Layout><DependenciesPage /></Layout>} />
        <Route path="/worklist" element={<Layout><MyTasksPage /></Layout>} />
        <Route path="/worklist/team/:teamId" element={<Layout><TeamPage /></Layout>} />
        <Route path="/worklist/project/:projectId" element={<Layout><ProjectPage /></Layout>} />
        <Route path="/recent-activity" element={<Layout><RecentActivityPage /></Layout>} />
        <Route path="/notifications" element={<Layout><NotificationsPage /></Layout>} />
        <Route path="/notifications/:notificationId/read" element={<Layout><ReadPage /></Layout>} />
        <Route path="/notifications/mark-all-read" element={<Layout><MarkAllReadPage /></Layout>} />
        <Route path="/marketplace" element={<Layout><ItemsPage /></Layout>} />
        <Route path="/marketplace/:itemId" element={<Layout><ItemsPage /></Layout>} />
        <Route path="/settings" element={<Layout><EmailPage /></Layout>} />
        <Route path="/admin/archive" element={<Layout><ArchiveTasksPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;