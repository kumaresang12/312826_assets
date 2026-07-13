import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { logout_admin } from '../api-client'

function LogoutPage() {
  const [status, setStatus] = useState('Logging out...')
  const navigate = useNavigate()

  useEffect(() => {
    const handleLogout = async () => {
      try {
        await logout_admin()
        setStatus('Logged out successfully')
      } catch (err) {
        setStatus('Logout failed, but clearing local session')
      } finally {
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        setTimeout(() => navigate('/login'), 1500)
      }
    }

    handleLogout()
  }, [navigate])

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="loading">
          {status}
        </div>
      </div>
    </div>
  )
}

export default LogoutPage