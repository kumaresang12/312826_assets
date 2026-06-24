import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ApplicationsPage from './pages/ApplicationsPage';
import IssuesPage from './pages/IssuesPage';
import TestRunsPage from './pages/Test-runsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/applications" element={<Layout><ApplicationsPage /></Layout>} />
        <Route path="/applications/:id" element={<Layout><ApplicationsPage /></Layout>} />
        <Route path="/issues" element={<Layout><IssuesPage /></Layout>} />
        <Route path="/issues/:id" element={<Layout><IssuesPage /></Layout>} />
        <Route path="/test-runs" element={<Layout><TestRunsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;