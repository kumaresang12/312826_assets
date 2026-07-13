import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { refresh_token } from '../api-client'

function RefreshPage() {
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    const handleRefresh = async () => {
      const refreshToken = localStorage.getItem('refresh_token')
      
      if (!refreshToken) {
        navigate('/login')
        return
      }

      try {
        const response = await refresh_token({ refresh_token: refreshToken })
        localStorage.setItem('access_token', response.access_token)
        localStorage.setItem('refresh_token', response.refresh_token)
        navigate('/dashboard')
      } catch (err) {
        setError((err as Error).message)
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        setTimeout(() => navigate('/login'), 2000)
      }
    }

    handleRefresh()
  }, [navigate])

  if (error) {
    return (
      <div className="login-container">
        <div className="login-card">
          <div className="error-message">
            {error}
          </div>
          <p>Redirecting to login...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="loading">
          Refreshing session...
        </div>
      </div>
    </div>
  )
}

export default RefreshPage