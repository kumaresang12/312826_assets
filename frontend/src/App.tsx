import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import FeatureFlagsPage from './pages/Feature-flagsPage';
import MigrationTasksPage from './pages/Migration-tasksPage';
import MigrationTaskDetailPage from './pages/TogglePage';
import SharedComponentsPage from './pages/Shared-componentsPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/feature-flags" element={<Layout><FeatureFlagsPage /></Layout>} />
        <Route path="/migration-tasks" element={<Layout><MigrationTasksPage /></Layout>} />
        <Route path="/migration-tasks/:id" element={<Layout><MigrationTaskDetailPage /></Layout>} />
        <Route path="/shared-components" element={<Layout><SharedComponentsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;