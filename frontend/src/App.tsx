import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import AgentsPage from './pages/AgentsPage';
import PipelinesPage from './pages/PipelinesPage';
import ExecutionsPage from './pages/ExecutionsPage';
import DataSourcesPage from './pages/Data-sourcesPage';
import InsightsPage from './pages/InsightsPage';
import MessagesPage from './pages/MessagesPage';
import WorkflowsPage from './pages/WorkflowsPage';
import AgentDetailPage from './pages/StartPage';
import PipelineDetailPage from './pages/ExecutePage';
import ExecutionDetailPage from './pages/CancelPage';
import DataSourceDetailPage from './pages/TestPage';
import InsightDetailPage from './pages/SyncPage';
import WorkflowDetailPage from './pages/ActivatePage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/agents" replace />} />
        <Route path="/agents" element={<Layout><AgentsPage /></Layout>} />
        <Route path="/agents/:id" element={<Layout><AgentDetailPage /></Layout>} />
        <Route path="/pipelines" element={<Layout><PipelinesPage /></Layout>} />
        <Route path="/pipelines/:id" element={<Layout><PipelineDetailPage /></Layout>} />
        <Route path="/executions" element={<Layout><ExecutionsPage /></Layout>} />
        <Route path="/executions/:id" element={<Layout><ExecutionDetailPage /></Layout>} />
        <Route path="/data-sources" element={<Layout><DataSourcesPage /></Layout>} />
        <Route path="/data-sources/:id" element={<Layout><DataSourceDetailPage /></Layout>} />
        <Route path="/insights" element={<Layout><InsightsPage /></Layout>} />
        <Route path="/insights/:id" element={<Layout><InsightDetailPage /></Layout>} />
        <Route path="/messages" element={<Layout><MessagesPage /></Layout>} />
        <Route path="/workflows" element={<Layout><WorkflowsPage /></Layout>} />
        <Route path="/workflows/:id" element={<Layout><WorkflowDetailPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;