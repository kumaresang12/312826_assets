import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import TestSuitesPage from './pages/TestSuitesPage'
import TestExecutionsPage from './pages/TestExecutionsPage'
import FrameworkConfigsPage from './pages/FrameworkConfigsPage'
import './App.css'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/test-suites" element={<TestSuitesPage />} />
          <Route path="/executions" element={<TestExecutionsPage />} />
          <Route path="/framework-config" element={<FrameworkConfigsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App