import React, { useEffect, useState } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { oauth_callback } from '../api-client'

function CallbackPage() {
  const { provider } = useParams<{ provider: string }>()
  const [searchParams] = useSearchParams()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    const handleCallback = async () => {
      if (!provider) {
        setError('Invalid provider')
        setLoading(false)
        return
      }

      const code = searchParams.get('code')
      const state = searchParams.get('state')

      if (!code) {
        setError('Authorization code not found')
        setLoading(false)
        return
      }

      try {
        const response = await oauth_callback(provider, { code, state: state || undefined })
        localStorage.setItem('access_token', response.access_token)
        localStorage.setItem('user_id', response.user.id)
        
        if (response.user.account_state === 'onboarding') {
          navigate('/onboarding/progress')
        } else {
          navigate('/courses')
        }
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }

    handleCallback()
  }, [provider, searchParams, navigate])

  return (
    <div className="auth-container">
      <div className="auth-card">
        {loading ? (
          <>
            <h1 className="auth-title">Processing authentication...</h1>
            <div style={{ textAlign: 'center' }}>
              <div className="loading-spinner" />
            </div>
          </>
        ) : error ? (
          <>
            <h1 className="auth-title">Authentication Error</h1>
            <div className="error-message">{error}</div>
          </>
        ) : (
          <>
            <h1 className="auth-title">Authentication Successful</h1>
            <div className="success-message">Redirecting...</div>
          </>
        )}
      </div>
    </div>
  )
}

export default CallbackPage