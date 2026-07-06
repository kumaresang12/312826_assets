import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import ProjectsPage from './pages/ProjectsPage'
import UsersPage from './pages/UsersPage'
import DeploymentsPage from './pages/DeploymentsPage'

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  const basename = BASE

  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/admin/users" element={<UsersPage />} />
          <Route path="/reports/deployments" element={<DeploymentsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App