import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { register_user, oauth_authorize } from '../api-client'
import type { RegisterUserRequest } from '../types'

function RegisterPage() {
  const [form, setForm] = useState<RegisterUserRequest & { confirm_password: string }>({
    email: '',
    password: '',
    confirm_password: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (form.password !== form.confirm_password) {
      setError('Passwords do not match')
      return
    }
    
    setLoading(true)
    setError(null)
    try {
      await register_user({ email: form.email, password: form.password })
      navigate('/auth/verify-email')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleOAuthLogin = (provider: string) => {
    oauth_authorize(provider)
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">Create Account</h1>
        
        <div className="oauth-buttons">
          <button 
            type="button" 
            className="btn btn-secondary"
            onClick={() => handleOAuthLogin('google')}
          >
            Sign up with Google
          </button>
          <button 
            type="button" 
            className="btn btn-secondary"
            onClick={() => handleOAuthLogin('microsoft')}
          >
            Sign up with Microsoft
          </button>
          <button 
            type="button" 
            className="btn btn-secondary"
            onClick={() => handleOAuthLogin('apple')}
          >
            Sign up with Apple
          </button>
        </div>

        <div className="divider">
          <span className="divider-text">or</span>
        </div>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">
              Email <span className="form-required">*</span>
            </label>
            <input
              type="email"
              className="input"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">
              Password <span className="form-required">*</span>
            </label>
            <input
              type="password"
              className="input"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              minLength={12}
              maxLength={128}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">
              Confirm Password <span className="form-required">*</span>
            </label>
            <input
              type="password"
              className="input"
              value={form.confirm_password}
              onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
            style={{ width: '100%', marginTop: 'var(--spacing-lg)' }}
          >
            {loading ? <span className="loading-spinner" /> : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default RegisterPage