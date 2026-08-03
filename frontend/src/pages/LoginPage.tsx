import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { login_user } from '../api-client'
import type { LoginRequest } from '../types'

export default function LoginPage() {
  const [form, setForm] = useState<LoginRequest>({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    
    try {
      const response = await login_user(form)
      localStorage.setItem('token', response.access_token)
      navigate('/submissions')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <h1 className="login-title">Sign In</h1>
        
        {error && (
          <div className="toast error" style={{ position: 'relative', marginBottom: '1rem' }}>
            {error}
          </div>
        )}
        
        <form onSubmit={handleSubmit} className="form">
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
              required
            />
          </div>
          
          <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>
            {loading ? <span className="loading-spinner" /> : 'Sign In'}
          </button>
        </form>
        
        <div className="login-link">
          <button
            type="button"
            onClick={() => navigate('/register')}
            style={{ background: 'none', border: 'none', color: 'var(--color-primary)', textDecoration: 'underline', cursor: 'pointer' }}
          >
            Register as Student
          </button>
        </div>
      </div>
    </div>
  )
}