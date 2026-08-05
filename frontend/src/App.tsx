import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import ConvertPage from './pages/ConvertPage'
import ConversionsPage from './pages/ConversionsPage'
import ExchangeRatesPage from './pages/Exchange-ratesPage'
import ConversionDetailPage from './pages/ConversionDetailPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<ConvertPage />} />
          <Route path="/history" element={<ConversionsPage />} />
          <Route path="/history/:id" element={<ConversionDetailPage />} />
          <Route path="/rates" element={<ExchangeRatesPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}