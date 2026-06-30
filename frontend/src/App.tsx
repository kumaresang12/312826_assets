import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import UtilitiesPage from './pages/UtilitiesPage';
import MigrationJobsPage from './pages/Migration-jobsPage';
import TestResultsPage from './pages/Test-resultsPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/utilities" element={<Layout><UtilitiesPage /></Layout>} />
        <Route path="/jobs" element={<Layout><MigrationJobsPage /></Layout>} />
        <Route path="/test-results" element={<Layout><TestResultsPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;