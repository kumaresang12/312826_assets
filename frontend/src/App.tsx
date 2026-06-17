import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import MigrationsPage from './pages/MigrationsPage';
import MigrationDetailPage from './pages/MigrationDetailPage';
import TestExecutionsPage from './pages/Test-executionsPage';
import ValidationsPage from './pages/ValidationsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/migrations" element={<Layout><MigrationsPage /></Layout>} />
        <Route path="/migrations/:id" element={<Layout><MigrationDetailPage /></Layout>} />
        <Route path="/tests" element={<Layout><TestExecutionsPage /></Layout>} />
        <Route path="/validations" element={<Layout><ValidationsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;