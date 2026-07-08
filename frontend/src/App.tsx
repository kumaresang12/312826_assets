import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import PackagesPage from './pages/PackagesPage'
import MigrationPage from './pages/MigrationPage'
import TestFilesPage from './pages/Test-filesPage'
import MigrationsPage from './pages/MigrationsPage'

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/packages" element={<Layout><PackagesPage /></Layout>} />
        <Route path="/packages/:id" element={<Layout><MigrationPage /></Layout>} />
        <Route path="/test-files" element={<Layout><TestFilesPage /></Layout>} />
        <Route path="/test-files/:id" element={<Layout><MigrationPage /></Layout>} />
        <Route path="/migrations" element={<Layout><MigrationsPage /></Layout>} />
        <Route path="/migrations/:id" element={<Layout><MigrationPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App