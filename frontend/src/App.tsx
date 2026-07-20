import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import TicketsPage from './pages/TicketsPage'
import TicketDetailPage from './pages/TicketDetailPage'
import AgentsPage from './pages/AgentsPage'
import AgentDetailPage from './pages/AgentDetailPage'
import KnowledgeBasePage from './pages/KnowledgeBasePage'
import KnowledgeDetailPage from './pages/KnowledgeDetailPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/tickets" element={<Layout><TicketsPage /></Layout>} />
        <Route path="/tickets/:id" element={<Layout><TicketDetailPage /></Layout>} />
        <Route path="/agents" element={<Layout><AgentsPage /></Layout>} />
        <Route path="/agents/:id" element={<Layout><AgentDetailPage /></Layout>} />
        <Route path="/knowledge-base" element={<Layout><KnowledgeBasePage /></Layout>} />
        <Route path="/knowledge-base/:id" element={<Layout><KnowledgeDetailPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}