import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import CalculationsPage from './pages/CalculationsPage'
import FormulasPage from './pages/FormulasPage'
import './App.css'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/calculator" />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/calculator" element={<CalculationsPage />} />
          <Route path="/history" element={<CalculationsPage />} />
          <Route path="/formulas" element={<FormulasPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App