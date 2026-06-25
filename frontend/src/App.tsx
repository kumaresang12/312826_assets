import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ApplicationsPage from './pages/ApplicationsPage';
import ApplicationDetailPage from './pages/ApplicationDetailPage';
import ComponentsPage from './pages/ComponentsPage';
import TestResultsPage from './pages/Test-resultsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/applications" element={<Layout><ApplicationsPage /></Layout>} />
        <Route path="/applications/:id" element={<Layout><ApplicationDetailPage /></Layout>} />
        <Route path="/components" element={<Layout><ComponentsPage /></Layout>} />
        <Route path="/test-results" element={<Layout><TestResultsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;