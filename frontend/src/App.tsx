import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import MigrationTasksPage from './pages/Migration-tasksPage';
import MigrationTaskDetailPage from './pages/MigrationTaskDetailPage';
import InfrastructureComponentsPage from './pages/Infrastructure-componentsPage';
import InfrastructureDetailPage from './pages/InfrastructureDetailPage';
import ValidationChecksPage from './pages/Validation-checksPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/migration-tasks" element={<Layout><MigrationTasksPage /></Layout>} />
        <Route path="/migration-tasks/:id" element={<Layout><MigrationTaskDetailPage /></Layout>} />
        <Route path="/infrastructure" element={<Layout><InfrastructureComponentsPage /></Layout>} />
        <Route path="/infrastructure/:id" element={<Layout><InfrastructureDetailPage /></Layout>} />
        <Route path="/validation-checks" element={<Layout><ValidationChecksPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;