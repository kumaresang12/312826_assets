import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ServicesPage from './pages/ServicesPage';
import BenchmarksPage from './pages/BenchmarksPage';
import TasksPage from './pages/TasksPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/services" element={<Layout><ServicesPage /></Layout>} />
        <Route path="/benchmarks" element={<Layout><BenchmarksPage /></Layout>} />
        <Route path="/tasks" element={<Layout><TasksPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;