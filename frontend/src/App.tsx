import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import RefreshPage from './pages/RefreshPage'
import LogoutPage from './pages/LogoutPage'
import AuthorsPage from './pages/AuthorsPage'
import BooksPage from './pages/BooksPage'

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={BASE}>
      <Routes>
        <Route path="/" element={<Navigate to="/authors" />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/refresh" element={<RefreshPage />} />
        <Route path="/logout" element={<LogoutPage />} />
        <Route path="/*" element={
          <Layout>
            <Routes>
              <Route path="/authors" element={<AuthorsPage />} />
              <Route path="/books" element={<BooksPage />} />
            </Routes>
          </Layout>
        } />
      </Routes>
    </BrowserRouter>
  )
}

export default App