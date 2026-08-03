import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ComponentsPage from './pages/ComponentsPage';
import ComponentDetailPage from './pages/ComponentDetailPage';
import TestResultsPage from './pages/Test-resultsPage';
import IncidentsPage from './pages/IncidentsPage';
import IncidentDetailPage from './pages/IncidentDetailPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/components" element={<Layout><ComponentsPage /></Layout>} />
        <Route path="/components/:id" element={<Layout><ComponentDetailPage /></Layout>} />
        <Route path="/test-results" element={<Layout><TestResultsPage /></Layout>} />
        <Route path="/incidents" element={<Layout><IncidentsPage /></Layout>} />
        <Route path="/incidents/:id" element={<Layout><IncidentDetailPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;