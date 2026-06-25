import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import JobsPage from './pages/JobsPage';
import JobDetailPage from './pages/TriggerPage';
import ExecutionsPage from './pages/ExecutionsPage';
import ExecutionDetailPage from './pages/CancelPage';
import MetricsPage from './pages/MetricsPage';
import MetricsSummaryPage from './pages/SummaryPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/jobs" replace />} />
        <Route path="/jobs" element={<Layout><JobsPage /></Layout>} />
        <Route path="/jobs/:id" element={<Layout><JobDetailPage /></Layout>} />
        <Route path="/executions" element={<Layout><ExecutionsPage /></Layout>} />
        <Route path="/executions/:id" element={<Layout><ExecutionDetailPage /></Layout>} />
        <Route path="/metrics" element={<Layout><MetricsPage /></Layout>} />
        <Route path="/metrics/summary" element={<Layout><MetricsSummaryPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;