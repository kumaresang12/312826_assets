import React, { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { verify_email } from '../api-client'

function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const handleVerification = async () => {
      const token = searchParams.get('token')
      
      if (!token) {
        setError('Verification token not found')
        setLoading(false)
        return
      }

      try {
        const user = await verify_email({ token })
        setSuccess(true)
        
        setTimeout(() => {
          if (user.account_state === 'onboarding') {
            navigate('/onboarding/progress')
          } else {
            navigate('/courses')
          }
        }, 2000)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }

    handleVerification()
  }, [searchParams, navigate])

  return (
    <div className="auth-container">
      <div className="auth-card">
        {loading ? (
          <>
            <h1 className="auth-title">Verifying email...</h1>
            <div style={{ textAlign: 'center' }}>
              <div className="loading-spinner" />
            </div>
          </>
        ) : error ? (
          <>
            <h1 className="auth-title">Verification Error</h1>
            <div className="error-message">{error}</div>
          </>
        ) : success ? (
          <>
            <h1 className="auth-title">Email Verified!</h1>
            <div className="success-message">
              Your email has been verified successfully. Redirecting to your dashboard...
            </div>
          </>
        ) : null}
      </div>
    </div>
  )
}

export default VerifyEmailPage