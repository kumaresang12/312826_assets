import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import AccountsPage from './pages/AccountsPage'
import TransactionsPage from './pages/TransactionsPage'
import PaymentsPage from './pages/PaymentsPage'
import ConfirmPage from './pages/ConfirmPage'
import ProfilePage from './pages/ProfilePage'
import ChangePasswordPage from './pages/Change-passwordPage'
import UsersPage from './pages/UsersPage'
import SummaryPage from './pages/SummaryPage'
import { BASE } from './api-client'

function App() {
  const basename = BASE

  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/accounts" element={<Layout><AccountsPage /></Layout>} />
        <Route path="/accounts/:id" element={<Layout><SummaryPage /></Layout>} />
        <Route path="/transactions" element={<Layout><TransactionsPage /></Layout>} />
        <Route path="/transactions/:id" element={<Layout><TransactionsPage /></Layout>} />
        <Route path="/payments/new" element={<Layout><PaymentsPage /></Layout>} />
        <Route path="/payments/:id/confirm" element={<Layout><ConfirmPage /></Layout>} />
        <Route path="/payments/:id/status" element={<Layout><SummaryPage /></Layout>} />
        <Route path="/settings/profile" element={<Layout><ProfilePage /></Layout>} />
        <Route path="/settings/security" element={<Layout><ChangePasswordPage /></Layout>} />
        <Route path="/admin/users" element={<Layout><UsersPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App