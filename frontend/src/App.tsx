import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ModulesPage from './pages/ModulesPage';
import ModuleDetailPage from './pages/ModuleDetailPage';
import ValidationsPage from './pages/ValidationsPage';
import ValidationDetailPage from './pages/ValidationDetailPage';
import BenchmarksPage from './pages/BenchmarksPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/modules" element={<Layout><ModulesPage /></Layout>} />
        <Route path="/modules/:id" element={<Layout><ModuleDetailPage /></Layout>} />
        <Route path="/validations" element={<Layout><ValidationsPage /></Layout>} />
        <Route path="/validations/:id" element={<Layout><ValidationDetailPage /></Layout>} />
        <Route path="/benchmarks" element={<Layout><BenchmarksPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;