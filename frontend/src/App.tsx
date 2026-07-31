import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DocumentsPage from './pages/DocumentsPage'
import DocumentDetailPage from './pages/DocumentDetailPage'
import EntitiesPage from './pages/EntitiesPage'
import EntityDetailPage from './pages/EntityDetailPage'
import QAPage from './pages/QAPage'
import { BASE } from './api-client'

const basename = BASE.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/documents" />} />
        <Route path="/*" element={
          <Layout>
            <Routes>
              <Route path="/documents" element={<DocumentsPage />} />
              <Route path="/documents/:id" element={<DocumentDetailPage />} />
              <Route path="/entities" element={<EntitiesPage />} />
              <Route path="/entities/:id" element={<EntityDetailPage />} />
              <Route path="/qa" element={<QAPage />} />
            </Routes>
          </Layout>
        } />
      </Routes>
    </BrowserRouter>
  )
}

export default App