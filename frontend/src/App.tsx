import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import ProjectsPage from './pages/ProjectsPage'
import ComponentsPage from './pages/ComponentsPage'
import TeamsPage from './pages/TeamsPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/components" element={<ComponentsPage />} />
          <Route path="/teams" element={<TeamsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App