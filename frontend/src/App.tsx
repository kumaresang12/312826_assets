import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import ContentPage from './pages/ContentPage'
import LeadsPage from './pages/LeadsPage'
import DashboardPage from './pages/DashboardPage'
import PageViewsPage from './pages/Page-viewsPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/content" element={<Layout><ContentPage /></Layout>} />
        <Route path="/leads" element={<Layout><LeadsPage /></Layout>} />
        <Route path="/page-views" element={<Layout><PageViewsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}