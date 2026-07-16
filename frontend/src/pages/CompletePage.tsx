import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { complete_onboarding } from '../api-client'

function CompletePage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  const handleComplete = async () => {
    setLoading(true)
    setError(null)
    
    try {
      await complete_onboarding()
      navigate('/courses')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="onboarding-container">
      <div className="card">
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '4rem', marginBottom: 'var(--spacing-lg)' }}>🎉</div>
          
          <h1 className="card-title" style={{ marginBottom: 'var(--spacing-md)' }}>
            Congratulations!
          </h1>
          
          <p style={{ fontSize: '1.125rem', color: 'var(--color-gray-600)', marginBottom: 'var(--spacing-xl)' }}>
            You've completed the onboarding process. Your account is ready to use!
          </p>

          {error && <div className="error-message">{error}</div>}

          <div style={{ display: 'flex', gap: 'var(--spacing-md)', justifyContent: 'center' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate('/onboarding/progress')}
            >
              View Progress
            </button>
            <button
              className="btn btn-primary"
              onClick={handleComplete}
              disabled={loading}
            >
              {loading ? <span className="loading-spinner" /> : 'Complete Onboarding'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default CompletePage