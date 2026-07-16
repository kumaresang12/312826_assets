import React, { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { oauth_authorize } from '../api-client'

function AuthorizePage() {
  const { provider } = useParams<{ provider: string }>()

  useEffect(() => {
    if (provider) {
      oauth_authorize(provider)
    }
  }, [provider])

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">Redirecting to {provider}...</h1>
        <div style={{ textAlign: 'center' }}>
          <div className="loading-spinner" />
        </div>
      </div>
    </div>
  )
}

export default AuthorizePage