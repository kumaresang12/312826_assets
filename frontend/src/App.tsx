import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import PipelinesPage from './pages/PipelinesPage';
import PipelineDetailPage from './pages/ExecutePage';
import ExecutionsPage from './pages/ExecutionsPage';
import ExecutionDetailPage from './pages/CancelPage';
import TransformationRulesPage from './pages/Transformation-rulesPage';
import ValidationResultsPage from './pages/Validation-resultsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/pipelines" element={<Layout><PipelinesPage /></Layout>} />
        <Route path="/pipelines/:id" element={<Layout><PipelineDetailPage /></Layout>} />
        <Route path="/executions" element={<Layout><ExecutionsPage /></Layout>} />
        <Route path="/executions/:id" element={<Layout><ExecutionDetailPage /></Layout>} />
        <Route path="/transformation-rules" element={<Layout><TransformationRulesPage /></Layout>} />
        <Route path="/validation-results" element={<Layout><ValidationResultsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;