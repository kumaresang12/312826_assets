import React, { useState } from 'react'
import { verify_customer_email } from '../api-client'

export default function VerifyEmailPage() {
  const [customerId, setCustomerId] = useState('')
  const [verificationToken, setVerificationToken] = useState('')
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [result, setResult] = useState<any>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!customerId || !verificationToken) {
      setToast('Please fill in all required fields')
      return
    }

    setLoading(true)
    try {
      const response = await verify_customer_email(customerId, {
        verification_token: verificationToken
      })
      setResult(response)
      setToast('Email verification successful!')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Verify Email</h1>
        <p className="page-subtitle">Verify a customer's email address with verification token</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Email Verification</h2>
        </div>
        <div className="card-content">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="customerId">Customer ID</label>
              <input
                type="text"
                id="customerId"
                className="form-input"
                placeholder="Enter customer UUID"
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="token">Verification Token</label>
              <input
                type="text"
                id="token"
                className="form-input"
                placeholder="Enter verification token"
                value={verificationToken}
                onChange={(e) => setVerificationToken(e.target.value)}
                required
              />
            </div>

            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={loading || !customerId || !verificationToken}
            >
              {loading ? (
                <>
                  <span className="loading-spinner"></span>
                  Verifying...
                </>
              ) : (
                'Verify Email'
              )}
            </button>
          </form>

          {result && (
            <div className="card" style={{ marginTop: '2rem', backgroundColor: 'var(--gray-50)' }}>
              <div className="card-content">
                <h3 style={{ marginBottom: '1rem', color: 'var(--success-color)' }}>
                  ✓ Verification Successful
                </h3>
                <div style={{ display: 'grid', gap: '0.5rem' }}>
                  <div>
                    <strong>Email Verified:</strong> {result.email_verified ? 'Yes' : 'No'}
                  </div>
                  <div>
                    <strong>Verified At:</strong> {new Date(result.verified_at).toLocaleString()}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('successful') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button 
            onClick={() => setToast(null)}
            style={{ marginLeft: '1rem', background: 'none', border: 'none', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>
      )}
    </div>
  )
}