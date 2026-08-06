import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ApplicationsPage from './pages/ApplicationsPage';
import ApplicationDetailPage from './pages/SubmitPage';
import NewApplicationPage from './pages/DocumentsPage';
import ReviewsPage from './pages/ReviewsPage';
import ReviewDetailPage from './pages/AssignPage';
import UsersPage from './pages/UsersPage';
import BusinessRulesPage from './pages/Business-rulesPage';
import NotificationsPage from './pages/NotificationsPage';
import DecisionsPage from './pages/DecisionsPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/applications" element={<Layout><ApplicationsPage /></Layout>} />
        <Route path="/applications/new" element={<Layout><NewApplicationPage /></Layout>} />
        <Route path="/applications/:id" element={<Layout><ApplicationDetailPage /></Layout>} />
        <Route path="/reviews" element={<Layout><ReviewsPage /></Layout>} />
        <Route path="/reviews/:id" element={<Layout><ReviewDetailPage /></Layout>} />
        <Route path="/users" element={<Layout><UsersPage /></Layout>} />
        <Route path="/business-rules" element={<Layout><BusinessRulesPage /></Layout>} />
        <Route path="/notifications" element={<Layout><NotificationsPage /></Layout>} />
        <Route path="/decisions" element={<Layout><DecisionsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;