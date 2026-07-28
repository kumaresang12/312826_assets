import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import MetricsPage from './pages/MetricsPage'
import IncidentsPage from './pages/IncidentsPage'
import KbDraftsPage from './pages/Kb-draftsPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<MetricsPage />} />
          <Route path="/incidents" element={<IncidentsPage />} />
          <Route path="/kb-drafts" element={<KbDraftsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App