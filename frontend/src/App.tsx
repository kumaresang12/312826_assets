import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ValidationRunsPage from './pages/Validation-runsPage';
import ValidationRunDetailPage from './pages/CancelPage';
import PerformanceTestsPage from './pages/Performance-testsPage';
import PerformanceTestDetailPage from './pages/StartPage';
import CutoverEventsPage from './pages/Cutover-eventsPage';
import CutoverEventDetailPage from './pages/RollbackPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/validation-runs" element={<Layout><ValidationRunsPage /></Layout>} />
        <Route path="/validation-runs/:id" element={<Layout><ValidationRunDetailPage /></Layout>} />
        <Route path="/performance-tests" element={<Layout><PerformanceTestsPage /></Layout>} />
        <Route path="/performance-tests/:id" element={<Layout><PerformanceTestDetailPage /></Layout>} />
        <Route path="/cutover-events" element={<Layout><CutoverEventsPage /></Layout>} />
        <Route path="/cutover-events/:id" element={<Layout><CutoverEventDetailPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;