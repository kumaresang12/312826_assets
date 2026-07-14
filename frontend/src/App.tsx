import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import VotersPage from './pages/VotersPage'
import VoterDetailPage from './pages/VoterDetailPage'
import ElectionsPage from './pages/ElectionsPage'
import ElectionDetailPage from './pages/ElectionDetailPage'
import AuditLogsPage from './pages/AuditLogsPage'

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/voters" />} />
          <Route path="/voters" element={<VotersPage />} />
          <Route path="/voters/:id" element={<VoterDetailPage />} />
          <Route path="/elections" element={<ElectionsPage />} />
          <Route path="/elections/:id" element={<ElectionDetailPage />} />
          <Route path="/audit" element={<AuditLogsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App