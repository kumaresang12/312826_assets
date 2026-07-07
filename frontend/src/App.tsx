import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import SystemsPage from './pages/SystemsPage'
import CapabilitiesPage from './pages/CapabilitiesPage'
import PersonnelPage from './pages/PersonnelPage'

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  const basename = BASE

  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/systems" />} />
          <Route path="/systems" element={<SystemsPage />} />
          <Route path="/capabilities" element={<CapabilitiesPage />} />
          <Route path="/personnel" element={<PersonnelPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App