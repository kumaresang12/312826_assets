import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import MigrationsPage from './pages/MigrationsPage';
import MigrationDetailPage from './pages/DashboardPage';
import TestResultsPage from './pages/Test-resultsPage';
import IncidentsPage from './pages/IncidentsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/migrations" replace />} />
        <Route path="/migrations" element={<Layout><MigrationsPage /></Layout>} />
        <Route path="/migrations/:id" element={<Layout><MigrationDetailPage /></Layout>} />
        <Route path="/test-results" element={<Layout><TestResultsPage /></Layout>} />
        <Route path="/incidents" element={<Layout><IncidentsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;