import { useState } from 'react'
import { resend_verification } from '../api-client'
import type { ResendVerificationRequest } from '../types'

export default function ResendVerificationPage() {
  const [form, setForm] = useState<ResendVerificationRequest>({
    email: ''
  })
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const response = await resend_verification(form)
      setMessage(response.message)
      setSuccess(true)
    } catch (error) {
      setMessage((error as Error).message)
      setSuccess(false)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Resend Verification</h1>
      </div>

      <div className="card" style={{ maxWidth: '500px', margin: '0 auto' }}>
        <div className="card-header">
          <h2 className="card-title">Resend Verification Email</h2>
        </div>
        <div className="card-content">
          <p style={{ marginBottom: '1.5rem', color: 'var(--text-muted)' }}>
            Enter your email address to receive a new verification email.
          </p>
          
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input
                  type="email"
                  className="form-input"
                  required
                  value={form.email}
                  onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="Enter your email address"
                />
              </div>
              <button 
                type="submit" 
                className="btn"
                disabled={loading}
              >
                {loading ? 'Sending...' : 'Resend Verification Email'}
              </button>
            </div>
          </form>

          {message && (
            <div 
              className={`toast ${success ? 'toast-success' : 'toast-error'}`}
              style={{ position: 'relative', margin: '1rem 0', top: 'auto', right: 'auto' }}
            >
              {message}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}