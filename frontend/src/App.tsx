import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import CustomersPage from './pages/CustomersPage'
import DocumentsPage from './pages/DocumentsPage'
import VerificationLogsPage from './pages/Verification-logsPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/customers" />} />
          <Route path="/customers" element={<CustomersPage />} />
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="/verification-logs" element={<VerificationLogsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App