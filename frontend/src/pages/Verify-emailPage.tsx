import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { verify_email } from '../api-client'
import type { EmailVerificationRequest } from '../types'

export default function VerifyEmailPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState<EmailVerificationRequest>({
    token: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccess(null)
    
    try {
      const response = await verify_email(form)
      setSuccess(response.message)
      setTimeout(() => navigate('/login'), 2000)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">Verify Email</h1>
        
        {error && (
          <div className="toast error" style={{ position: 'relative', top: 0, right: 0, marginBottom: '1rem' }}>
            {error}
          </div>
        )}
        
        {success && (
          <div className="toast" style={{ position: 'relative', top: 0, right: 0, marginBottom: '1rem' }}>
            {success}
          </div>
        )}
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Verification Token</label>
            <input
              type="text"
              className="form-input"
              value={form.token}
              onChange={(e) => setForm({ ...form, token: e.target.value })}
              placeholder="Enter verification token from email"
              required
            />
          </div>
          
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Verifying...' : 'Verify Email'}
          </button>
        </form>
        
        <div className="auth-link">
          <a href="/login">Back to Login</a>
        </div>
      </div>
    </div>
  )
}