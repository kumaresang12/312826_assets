import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import MigrationProjectsPage from './pages/Migration-projectsPage'
import ComponentsPage from './pages/ComponentsPage'

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={BASE}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/projects" element={<Layout><MigrationProjectsPage /></Layout>} />
        <Route path="/components" element={<Layout><ComponentsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App