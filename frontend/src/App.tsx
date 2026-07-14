import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import StudentsPage from './pages/StudentsPage'
import StudentDetailPage from './pages/StudentDetailPage'
import HoldsPage from './pages/HoldsPage'
import PaymentsPage from './pages/PaymentsPage'
import DocumentsPage from './pages/DocumentsPage'
import AuditLogsPage from './pages/AuditLogsPage'
import './App.css'

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')
const basename = BASE || '/'

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/students" />} />
          <Route path="/students" element={<StudentsPage />} />
          <Route path="/students/:id" element={<StudentDetailPage />} />
          <Route path="/holds" element={<HoldsPage />} />
          <Route path="/payments" element={<PaymentsPage />} />
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="/audit" element={<AuditLogsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App