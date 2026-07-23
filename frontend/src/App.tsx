import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import MembersPage from './pages/MembersPage'
import MePage from './pages/MePage'
import DependentsPage from './pages/DependentsPage'
import CoveragePage from './pages/CoveragePage'
import ClaimsPage from './pages/ClaimsPage'
import PlansPage from './pages/PlansPage'

export default function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<Layout><MePage /></Layout>} />
        <Route path="/profile" element={<Layout><MePage /></Layout>} />
        <Route path="/dependents" element={<Layout><DependentsPage /></Layout>} />
        <Route path="/coverage" element={<Layout><CoveragePage /></Layout>} />
        <Route path="/claims" element={<Layout><ClaimsPage /></Layout>} />
        <Route path="/admin/members" element={<Layout><MembersPage /></Layout>} />
        <Route path="/admin/dependents" element={<Layout><DependentsPage /></Layout>} />
        <Route path="/admin/plans" element={<Layout><PlansPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}