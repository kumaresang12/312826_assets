import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { logout } from '../api-client'

export default function LogoutPage() {
  const navigate = useNavigate()

  useEffect(() => {
    const performLogout = async () => {
      try {
        await logout()
      } catch (error) {
        console.error('Logout error:', error)
      } finally {
        localStorage.removeItem('auth_token')
        localStorage.removeItem('user_type')
        navigate('/login')
      }
    }
    performLogout()
  }, [navigate])

  return (
    <div className="loading">
      <div className="spinner"></div>
    </div>
  )
}