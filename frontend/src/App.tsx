import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import SubsystemsPage from './pages/SubsystemsPage';
import SubsystemDetailPage from './pages/SubsystemDetailPage';
import TestSuitesPage from './pages/Test-suitesPage';
import BuildConfigsPage from './pages/Build-configsPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/subsystems" element={<Layout><SubsystemsPage /></Layout>} />
        <Route path="/subsystems/:id" element={<Layout><SubsystemDetailPage /></Layout>} />
        <Route path="/test-suites" element={<Layout><TestSuitesPage /></Layout>} />
        <Route path="/build-configs" element={<Layout><BuildConfigsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;