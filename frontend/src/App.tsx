import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import MigrationProjectsPage from './pages/Migration-projectsPage'
import ComponentsPage from './pages/ComponentsPage'
import TestCasesPage from './pages/Test-casesPage'
import { BASE } from './api-client'

const basename = BASE.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/projects" element={<MigrationProjectsPage />} />
          <Route path="/components" element={<ComponentsPage />} />
          <Route path="/test-cases" element={<TestCasesPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App