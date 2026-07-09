import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import StudentsPage from './pages/StudentsPage'
import ChecklistPage from './pages/ChecklistPage'
import DocumentsPage from './pages/DocumentsPage'
import IntegrationsPage from './pages/IntegrationsPage'

export default function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/students" element={<StudentsPage />} />
          <Route path="/students/:id" element={<ChecklistPage />} />
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="/integrations" element={<IntegrationsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}