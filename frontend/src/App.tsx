import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ApplicationsPage from './pages/ApplicationsPage';
import WavesPage from './pages/WavesPage';
import ExecutionsPage from './pages/ExecutionsPage';
import ApplicationDetailPage from './pages/ApplicationDetailPage';
import WaveDetailPage from './pages/WaveDetailPage';
import ExecutionDetailPage from './pages/ExecutionDetailPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/applications" element={<Layout><ApplicationsPage /></Layout>} />
        <Route path="/applications/:id" element={<Layout><ApplicationDetailPage /></Layout>} />
        <Route path="/waves" element={<Layout><WavesPage /></Layout>} />
        <Route path="/waves/:id" element={<Layout><WaveDetailPage /></Layout>} />
        <Route path="/executions" element={<Layout><ExecutionsPage /></Layout>} />
        <Route path="/executions/:id" element={<Layout><ExecutionDetailPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;