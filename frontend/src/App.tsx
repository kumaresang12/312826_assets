import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import DocumentsPage from './pages/DocumentsPage';
import ExtractionsPage from './pages/ExtractionsPage';
import ValidationRulesPage from './pages/Validation-rulesPage';
import PipelinesPage from './pages/PipelinesPage';
import PipelineExecutionsPage from './pages/Pipeline-executionsPage';
import AgentsPage from './pages/AgentsPage';
import IntegrationsPage from './pages/IntegrationsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/documents" element={<Layout><DocumentsPage /></Layout>} />
        <Route path="/documents/:id" element={<Layout><DocumentsPage /></Layout>} />
        <Route path="/extractions" element={<Layout><ExtractionsPage /></Layout>} />
        <Route path="/extractions/:id" element={<Layout><ExtractionsPage /></Layout>} />
        <Route path="/validation-rules" element={<Layout><ValidationRulesPage /></Layout>} />
        <Route path="/validation-rules/:id" element={<Layout><ValidationRulesPage /></Layout>} />
        <Route path="/pipelines" element={<Layout><PipelinesPage /></Layout>} />
        <Route path="/pipelines/:id" element={<Layout><PipelinesPage /></Layout>} />
        <Route path="/executions" element={<Layout><PipelineExecutionsPage /></Layout>} />
        <Route path="/executions/:id" element={<Layout><PipelineExecutionsPage /></Layout>} />
        <Route path="/agents" element={<Layout><AgentsPage /></Layout>} />
        <Route path="/agents/:id" element={<Layout><AgentsPage /></Layout>} />
        <Route path="/integrations" element={<Layout><IntegrationsPage /></Layout>} />
        <Route path="/integrations/:id" element={<Layout><IntegrationsPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;