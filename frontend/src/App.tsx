import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import TicketsPage from './pages/TicketsPage'
import AgentsPage from './pages/AgentsPage'
import WorkloadPage from './pages/WorkloadPage'
import QueuesPage from './pages/QueuesPage'
import MetricsPage from './pages/MetricsPage'

const BASE_URL = import.meta.env.BASE_URL.replace(/\/$/, '')

export default function App() {
  return (
    <BrowserRouter basename={BASE_URL}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/tickets" />} />
          <Route path="/tickets" element={<TicketsPage />} />
          <Route path="/agents" element={<AgentsPage />} />
          <Route path="/workload" element={<WorkloadPage />} />
          <Route path="/queues" element={<QueuesPage />} />
          <Route path="/metrics" element={<MetricsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}