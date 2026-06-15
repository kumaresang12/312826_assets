import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import DocumentsPage from './pages/DocumentsPage'
import DocumentDetailPage from './pages/DocumentDetailPage'
import ExtractionConfigsPage from './pages/Extraction-configsPage'
import ExtractionConfigDetailPage from './pages/ExtractionConfigDetailPage'
import ValidationRulesPage from './pages/Validation-rulesPage'
import ValidationRuleDetailPage from './pages/ValidationRuleDetailPage'
import PipelinesPage from './pages/PipelinesPage'
import PipelineDetailPage from './pages/PipelineDetailPage'
import ExecutionsPage from './pages/ExecutionsPage'
import ExecutionDetailPage from './pages/RetryPage'
import AgentsPage from './pages/AgentsPage'
import AgentDetailPage from './pages/AgentDetailPage'
import IntegrationsPage from './pages/IntegrationsPage'
import IntegrationDetailPage from './pages/IntegrationDetailPage'
import WorkflowsPage from './pages/WorkflowsPage'
import WorkflowDetailPage from './pages/WorkflowDetailPage'
import WorkflowRunsPage from './pages/Workflow-runsPage'
import WorkflowRunDetailPage from './pages/WorkflowRunDetailPage'
const basename = import.meta.env.BASE_URL.replace(/\/$/, '')
export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/documents" element={<Layout><DocumentsPage /></Layout>} />
        <Route path="/documents/:id" element={<Layout><DocumentDetailPage /></Layout>} />
        <Route path="/extraction-configs" element={<Layout><ExtractionConfigsPage /></Layout>} />
        <Route path="/extraction-configs/:id" element={<Layout><ExtractionConfigDetailPage /></Layout>} />
        <Route path="/validation-rules" element={<Layout><ValidationRulesPage /></Layout>} />
        <Route path="/validation-rules/:id" element={<Layout><ValidationRuleDetailPage /></Layout>} />
        <Route path="/pipelines" element={<Layout><PipelinesPage /></Layout>} />
        <Route path="/pipelines/:id" element={<Layout><PipelineDetailPage /></Layout>} />
        <Route path="/executions" element={<Layout><ExecutionsPage /></Layout>} />
        <Route path="/executions/:id" element={<Layout><ExecutionDetailPage /></Layout>} />
        <Route path="/agents" element={<Layout><AgentsPage /></Layout>} />
        <Route path="/agents/:id" element={<Layout><AgentDetailPage /></Layout>} />
        <Route path="/integrations" element={<Layout><IntegrationsPage /></Layout>} />
        <Route path="/integrations/:id" element={<Layout><IntegrationDetailPage /></Layout>} />
        <Route path="/workflows" element={<Layout><WorkflowsPage /></Layout>} />
        <Route path="/workflows/:id" element={<Layout><WorkflowDetailPage /></Layout>} />
        <Route path="/workflow-runs" element={<Layout><WorkflowRunsPage /></Layout>} />
        <Route path="/workflow-runs/:id" element={<Layout><WorkflowRunDetailPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}