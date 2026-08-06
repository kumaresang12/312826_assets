import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import VendorsPage from './pages/VendorsPage'
import DocumentsPage from './pages/DocumentsPage'
import ComplianceStatusPage from './pages/Compliance-statusPage'

export default function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')
  
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/vendors" />} />
        <Route path="/*" element={
          <Layout>
            <Routes>
              <Route path="/vendors" element={<VendorsPage />} />
              <Route path="/documents" element={<DocumentsPage />} />
              <Route path="/compliance" element={<ComplianceStatusPage />} />
            </Routes>
          </Layout>
        } />
      </Routes>
    </BrowserRouter>
  )
}