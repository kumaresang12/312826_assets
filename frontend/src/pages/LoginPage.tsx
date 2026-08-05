import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { LoginRequest } from '../types'
import { login_user } from '../api-client'

export default function LoginPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState<LoginRequest>({ email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.email || !form.password) {
      setError('Email and password are required')
      return
    }

    try {
      setLoading(true)
      setError(null)
      await login_user(form)
      navigate('/dashboard')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const fillDemo = (role: 'teacher' | 'admin') => {
    setForm({
      email: `${role}@demo.com`,
      password: `${role}123`,
    })
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <h1 className="login-title">Welcome Back</h1>
          <p className="login-subtitle">Sign in to your account</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input
              type="email"
              className="form-input"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-input"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              minLength={6}
              required
            />
          </div>

          {error && (
            <div style={{ color: 'var(--error-color)', marginBottom: '1rem', fontSize: '0.875rem' }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            className="button button-primary"
            style={{ width: '100%' }}
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>

          <div className="demo-buttons">
            <button
              type="button"
              className="button button-secondary"
              onClick={() => fillDemo('teacher')}
            >
              Demo Teacher
            </button>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => fillDemo('admin')}
            >
              Demo Admin
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}