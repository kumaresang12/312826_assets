import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import ConvertPage from './pages/ConvertPage'
import RatesPage from './pages/RatesPage'
import ProvidersPage from './pages/ProvidersPage'
import ConversionsPage from './pages/ConversionsPage'

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')

export default function App() {
  const basename = BASE

  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/convert" />} />
          <Route path="/convert" element={<ConvertPage />} />
          <Route path="/rates" element={<RatesPage />} />
          <Route path="/providers" element={<ProvidersPage />} />
          <Route path="/conversions" element={<ConversionsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}