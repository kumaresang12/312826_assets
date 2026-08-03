import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { logout_user } from '../api-client'

export default function LogoutPage() {
  const navigate = useNavigate()

  useEffect(() => {
    const performLogout = async () => {
      try {
        await logout_user()
      } catch (err) {
        console.error('Logout error:', err)
      } finally {
        localStorage.removeItem('auth_token')
        localStorage.removeItem('user_role')
        navigate('/login')
      }
    }
    performLogout()
  }, [navigate])

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="loading">
          <div className="spinner"></div>
        </div>
        <p style={{ textAlign: 'center', marginTop: '1rem' }}>Signing out...</p>
      </div>
    </div>
  )
}