import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import WavesPage from './pages/WavesPage';
import BundlesPage from './pages/BundlesPage';
import ExecutionsPage from './pages/ExecutionsPage';
import BundleDetailPage from './pages/BundleDetailPage';
import ExecutionDetailPage from './pages/ExecutionDetailPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/waves" element={<Layout><WavesPage /></Layout>} />
        <Route path="/bundles" element={<Layout><BundlesPage /></Layout>} />
        <Route path="/bundles/:id" element={<Layout><BundleDetailPage /></Layout>} />
        <Route path="/executions" element={<Layout><ExecutionsPage /></Layout>} />
        <Route path="/executions/:id" element={<Layout><ExecutionDetailPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;