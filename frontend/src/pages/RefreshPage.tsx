import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { refresh_token } from '../api-client'

export default function RefreshPage() {
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)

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
        navigate('/calculator')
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
      <div className="auth-container">
        <div className="auth-card">
          <div className="error-state">
            Token refresh failed: {error}
            <br />
            Redirecting to login...
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="loading-state">
      <span className="spinner"></span>
      Refreshing session...
    </div>
  )
}