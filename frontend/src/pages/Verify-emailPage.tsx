import { useState } from 'react'
import { verify_email } from '../api-client'
import type { EmailVerificationRequest } from '../types'

export default function VerifyEmailPage() {
  const [form, setForm] = useState<EmailVerificationRequest>({
    token: '',
    email: ''
  })
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const response = await verify_email(form)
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
        <h1 className="page-title">Email Verification</h1>
      </div>

      <div className="card" style={{ maxWidth: '500px', margin: '0 auto' }}>
        <div className="card-header">
          <h2 className="card-title">Verify Your Email Address</h2>
        </div>
        <div className="card-content">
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
              <div className="form-group">
                <label className="form-label">Verification Token</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={form.token}
                  onChange={(e) => setForm(prev => ({ ...prev, token: e.target.value }))}
                  placeholder="Enter verification token from email"
                />
              </div>
              <button 
                type="submit" 
                className="btn"
                disabled={loading}
              >
                {loading ? 'Verifying...' : 'Verify Email'}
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