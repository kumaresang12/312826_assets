import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import CalculationsPage from './pages/CalculationsPage'
import ClearPage from './pages/ClearPage'
import PreferencesPage from './pages/PreferencesPage'
import { BASE } from './api-client'

const basename = BASE.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/calculator" />} />
        <Route path="/calculator" element={<Layout><CalculationsPage /></Layout>} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/history" element={<Layout><ClearPage /></Layout>} />
        <Route path="/settings" element={<Layout><PreferencesPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App