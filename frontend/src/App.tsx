import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import LeadsPage from './pages/LeadsPage';
import SubmitPage from './pages/SubmitPage';
import AssignPage from './pages/AssignPage';
import QualityScorePage from './pages/Quality-scorePage';
import AssignmentHistoryPage from './pages/Assignment-historyPage';
import TeamMembersPage from './pages/Team-membersPage';
import NotificationsPage from './pages/NotificationsPage';
import ReadPage from './pages/ReadPage';
import MarkAllReadPage from './pages/Mark-all-readPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/leads/new" element={<Layout><SubmitPage /></Layout>} />
        <Route path="/leads" element={<Layout><LeadsPage /></Layout>} />
        <Route path="/leads/:id" element={<Layout><QualityScorePage /></Layout>} />
        <Route path="/review" element={<Layout><AssignPage /></Layout>} />
        <Route path="/team" element={<Layout><TeamMembersPage /></Layout>} />
        <Route path="/notifications" element={<Layout><NotificationsPage /></Layout>} />
        <Route path="/assignment-history/:id" element={<Layout><AssignmentHistoryPage /></Layout>} />
        <Route path="/notification/:id" element={<Layout><ReadPage /></Layout>} />
        <Route path="/mark-all-read" element={<Layout><MarkAllReadPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;