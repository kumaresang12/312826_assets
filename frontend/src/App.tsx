import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import SearchPage from './pages/SearchPage'
import QuotePage from './pages/QuotePage'
import WatchlistPage from './pages/WatchlistPage'
import MarketStatusPage from './pages/Market-statusPage'
import { BASE } from './api-client'

const basename = BASE.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<SearchPage />} />
          <Route path="/quote/:ticker" element={<QuotePage />} />
          <Route path="/watchlist" element={<WatchlistPage />} />
          <Route path="/market" element={<MarketStatusPage />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App