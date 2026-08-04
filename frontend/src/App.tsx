import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import CalculationsPage from './pages/CalculationsPage'
import ClearPage from './pages/ClearPage'
import PreferencesPage from './pages/PreferencesPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/calculator" />} />
          <Route path="/calculator" element={<CalculationsPage />} />
          <Route path="/history" element={<ClearPage />} />
          <Route path="/settings" element={<PreferencesPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App