import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import TicketsPage from './pages/TicketsPage'
import AgentsPage from './pages/AgentsPage'
import CategoriesPage from './pages/CategoriesPage'
import TeamsPage from './pages/TeamsPage'

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/tickets" />} />
          <Route path="/tickets" element={<TicketsPage />} />
          <Route path="/agents" element={<AgentsPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/teams" element={<TeamsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App