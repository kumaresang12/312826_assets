import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import RegisterPage from './pages/RegisterPage'
import VerifyEmailPage from './pages/Verify-emailPage'
import CheckEmailPage from './pages/Check-emailPage'
import PasswordResetRequestPage from './pages/Password-reset-requestPage'
import AddressPage from './pages/AddressPage'
import AddressesPage from './pages/AddressesPage'
import DependentsPage from './pages/DependentsPage'
import DashboardPage from './pages/DashboardPage'
import UsersPage from './pages/UsersPage'
import './App.css'

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')

function HomePage() {
  return (
    <div className="home-page">
      <div className="hero-section">
        <h1>User Registration System</h1>
        <p>Register as a user or guardian to get started</p>
        <div className="action-buttons">
          <button className="btn btn-primary" onClick={() => window.location.href = `${BASE}/register`}>
            Register as User
          </button>
          <button className="btn btn-secondary" onClick={() => window.location.href = `${BASE}/register/guardian`}>
            Register as Guardian
          </button>
        </div>
        <div className="help-links">
          <a href={`${BASE}/password-reset`}>Reset Password</a>
        </div>
      </div>
    </div>
  )
}

function App() {
  const basename = BASE

  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/register/address" element={<AddressPage />} />
          <Route path="/register/guardian" element={<DependentsPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/check-email" element={<CheckEmailPage />} />
          <Route path="/password-reset" element={<PasswordResetRequestPage />} />
          <Route path="/addresses" element={<AddressesPage />} />
          <Route path="/guardian/:id" element={<DashboardPage />} />
          <Route path="/users" element={<UsersPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App