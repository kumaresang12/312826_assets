import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import CalculationsPage from './pages/CalculationsPage'
import SessionsPage from './pages/SessionsPage'
import { BASE } from './api-client'

const basename = BASE

export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<CalculationsPage />} />
          <Route path="/history" element={<CalculationsPage />} />
          <Route path="/sessions" element={<SessionsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}