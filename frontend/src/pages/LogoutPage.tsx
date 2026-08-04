import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { logout_user } from '../api-client'

export default function LogoutPage() {
  const navigate = useNavigate()

  useEffect(() => {
    const handleLogout = async () => {
      try {
        await logout_user()
      } catch (err) {
        console.error('Logout error:', err)
      } finally {
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        navigate('/login')
      }
    }
    handleLogout()
  }, [navigate])

  return (
    <div className="loading-state">
      <span className="spinner"></span>
      Logging out...
    </div>
  )
}