import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { reset_password } from '../api-client'
import type { ResetPasswordRequest } from '../types'

export default function ResetPasswordPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState<ResetPasswordRequest>({ email: '' })
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setMessage(null)

    try {
      const response = await reset_password(form)
      setMessage(response.message)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <h1 className="login-title">Reset Password</h1>
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-input"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>

          {error && (
            <div className="mb-4" style={{ color: 'var(--color-danger)' }}>
              {error}
            </div>
          )}

          {message && (
            <div className="mb-4" style={{ color: 'var(--color-success)' }}>
              {message}
            </div>
          )}

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%' }}
            disabled={loading}
          >
            {loading ? 'Sending...' : 'Send Reset Email'}
          </button>
        </form>

        <div className="text-center mt-4">
          <a 
            href="#"
            onClick={(e) => { e.preventDefault(); navigate('/login'); }}
          >
            Back to Login
          </a>
        </div>
      </div>
    </div>
  )
}