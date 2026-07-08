import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import LookupPage from './pages/LookupPage'
import ResultsPage from './pages/ResultsPage'
import UploadPage from './pages/UploadPage'
import ValidatePage from './pages/ValidatePage'
import PublishPage from './pages/PublishPage'
import UnpublishPage from './pages/UnpublishPage'
import AuditLogsPage from './pages/Audit-logsPage'
import { BASE } from './api-client'

const basename = BASE.replace(/\/$/, '')

export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/lookup" />} />
          <Route path="/lookup" element={<LookupPage />} />
          <Route path="/results" element={<ResultsPage />} />
          <Route path="/upload" element={<UploadPage />} />
          <Route path="/validate" element={<ValidatePage />} />
          <Route path="/publish" element={<PublishPage />} />
          <Route path="/unpublish" element={<UnpublishPage />} />
          <Route path="/audit-logs" element={<AuditLogsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}