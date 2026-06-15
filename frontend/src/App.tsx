import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import AgentsPage from './pages/AgentsPage'
import AgentDetailPage from './pages/AgentDetailPage'
import PipelinesPage from './pages/PipelinesPage'
import PipelineDetailPage from './pages/PipelineDetailPage'
import ExecutionsPage from './pages/ExecutionsPage'
import ExecutionDetailPage from './pages/ExecutionDetailPage'
import DataSourcesPage from './pages/Data-sourcesPage'
import DataSourceDetailPage from './pages/DataSourceDetailPage'
import AnalysesPage from './pages/AnalysesPage'
import AnalysisDetailPage from './pages/AnalysisDetailPage'
import InsightsPage from './pages/InsightsPage'
import InsightDetailPage from './pages/InsightDetailPage'
import WorkflowsPage from './pages/WorkflowsPage'
import WorkflowDetailPage from './pages/WorkflowDetailPage'
import MessagesPage from './pages/MessagesPage'
import MessageDetailPage from './pages/MessageDetailPage'
import EventsPage from './pages/EventsPage'
import EventDetailPage from './pages/EventDetailPage'
const basename = import.meta.env.BASE_URL.replace(/\/$/, '')
export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/agents" element={<Layout><AgentsPage /></Layout>} />
        <Route path="/agents/:id" element={<Layout><AgentDetailPage /></Layout>} />
        <Route path="/pipelines" element={<Layout><PipelinesPage /></Layout>} />
        <Route path="/pipelines/:id" element={<Layout><PipelineDetailPage /></Layout>} />
        <Route path="/executions" element={<Layout><ExecutionsPage /></Layout>} />
        <Route path="/executions/:id" element={<Layout><ExecutionDetailPage /></Layout>} />
        <Route path="/data-sources" element={<Layout><DataSourcesPage /></Layout>} />
        <Route path="/data-sources/:id" element={<Layout><DataSourceDetailPage /></Layout>} />
        <Route path="/analyses" element={<Layout><AnalysesPage /></Layout>} />
        <Route path="/analyses/:id" element={<Layout><AnalysisDetailPage /></Layout>} />
        <Route path="/insights" element={<Layout><InsightsPage /></Layout>} />
        <Route path="/insights/:id" element={<Layout><InsightDetailPage /></Layout>} />
        <Route path="/workflows" element={<Layout><WorkflowsPage /></Layout>} />
        <Route path="/workflows/:id" element={<Layout><WorkflowDetailPage /></Layout>} />
        <Route path="/messages" element={<Layout><MessagesPage /></Layout>} />
        <Route path="/messages/:id" element={<Layout><MessageDetailPage /></Layout>} />
        <Route path="/events" element={<Layout><EventsPage /></Layout>} />
        <Route path="/events/:id" element={<Layout><EventDetailPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  )
}