import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import CandidatesPage from './pages/CandidatesPage'
import DocumentsPage from './pages/DocumentsPage'
import ApprovalsPage from './pages/ApprovalsPage'
import AssetsPage from './pages/AssetsPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/candidates" />} />
          <Route path="/candidates" element={<CandidatesPage />} />
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="/approvals" element={<ApprovalsPage />} />
          <Route path="/assets" element={<AssetsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App