import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import RegisterPage from './pages/RegisterPage'
import LoginPage from './pages/LoginPage'
import LogoutPage from './pages/LogoutPage'
import RefreshPage from './pages/RefreshPage'
import CalculatePage from './pages/CalculatePage'
import ClearPage from './pages/ClearPage'
import StatePage from './pages/StatePage'
import MemoryPage from './pages/MemoryPage'
import AddPage from './pages/AddPage'
import SubtractPage from './pages/SubtractPage'
import HistoryPage from './pages/HistoryPage'
import ReusePage from './pages/ReusePage'
import ExportPage from './pages/ExportPage'
import ProfilePage from './pages/ProfilePage'
import ChangePasswordPage from './pages/Change-passwordPage'
import DeletePage from './pages/DeletePage'

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')
  
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/calculator" />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/logout" element={<LogoutPage />} />
          <Route path="/refresh" element={<RefreshPage />} />
          <Route path="/calculator" element={<CalculatePage />} />
          <Route path="/clear" element={<ClearPage />} />
          <Route path="/state" element={<StatePage />} />
          <Route path="/memory" element={<MemoryPage />} />
          <Route path="/add" element={<AddPage />} />
          <Route path="/subtract" element={<SubtractPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/reuse" element={<ReusePage />} />
          <Route path="/export" element={<ExportPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/change-password" element={<ChangePasswordPage />} />
          <Route path="/delete" element={<DeletePage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App