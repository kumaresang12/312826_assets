import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import ConvertPage from './pages/ConvertPage'
import ConversionsPage from './pages/ConversionsPage'
import RatesPage from './pages/RatesPage'
import CurrenciesPage from './pages/CurrenciesPage'
import FavoritesPage from './pages/FavoritesPage'

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={BASE}>
      <Layout>
        <Routes>
          <Route path="/" element={<ConvertPage />} />
          <Route path="/conversions" element={<ConversionsPage />} />
          <Route path="/rates" element={<RatesPage />} />
          <Route path="/currencies" element={<CurrenciesPage />} />
          <Route path="/favorites" element={<FavoritesPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App