import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { login } from '../api-client'
import type { LoginRequest } from '../types'

export default function LoginPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState<LoginRequest>({ identifier: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const response = await login(form)
      localStorage.setItem('auth_token', response.token)
      localStorage.setItem('user_type', response.user_type)
      
      if (response.user_type === 'admin') {
        navigate('/admin/dashboard')
      } else {
        navigate('/dashboard')
      }
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <h1 className="login-title">Student Portal</h1>
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email or Student ID</label>
            <input
              type="text"
              className="form-input"
              value={form.identifier}
              onChange={(e) => setForm({ ...form, identifier: e.target.value })}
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
              required
              minLength={12}
            />
          </div>

          {error && (
            <div className="mb-4" style={{ color: 'var(--color-danger)' }}>
              {error}
            </div>
          )}

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%' }}
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="text-center mt-4">
          <a 
            href="#"
            onClick={(e) => { e.preventDefault(); navigate('/reset-password'); }}
          >
            Forgot Password?
          </a>
        </div>
      </div>
    </div>
  )
}