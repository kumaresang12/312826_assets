import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import StudentsPage from './pages/StudentsPage'
import DocumentsPage from './pages/DocumentsPage'
import VerificationRequestsPage from './pages/Verification-requestsPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/students" />} />
          <Route path="/students" element={<StudentsPage />} />
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="/verification-requests" element={<VerificationRequestsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App