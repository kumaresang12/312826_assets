import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import CalculationsPage from './pages/CalculationsPage'
import ConstantsPage from './pages/ConstantsPage'
import SettingsPage from './pages/SettingsPage'
import { BASE } from './api-client'

const basename = BASE.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><CalculationsPage /></Layout>} />
        <Route path="/history" element={<Layout><CalculationsPage /></Layout>} />
        <Route path="/constants" element={<Layout><ConstantsPage /></Layout>} />
        <Route path="/settings" element={<Layout><SettingsPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App