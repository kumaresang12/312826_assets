import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { login } from '../api-client'
import type { LoginRequest } from '../types'

export default function LoginPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState<LoginRequest>({ username: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    
    try {
      const response = await login(form)
      localStorage.setItem('token', response.token)
      localStorage.setItem('user', JSON.stringify(response.user))
      navigate('/students')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-container">
      <form className="login-form" onSubmit={handleSubmit}>
        <h1 className="login-title">AJU Attendance System</h1>
        
        {error && <div className="error">{error}</div>}
        
        <div className="form-grid">
          <div className="input-group">
            <label className="label">Username</label>
            <input 
              type="text"
              className="input"
              value={form.username}
              onChange={(e) => setForm(prev => ({ ...prev, username: e.target.value }))}
              required
            />
          </div>
          
          <div className="input-group">
            <label className="label">Password</label>
            <input 
              type="password"
              className="input"
              value={form.password}
              onChange={(e) => setForm(prev => ({ ...prev, password: e.target.value }))}
              required
            />
          </div>
          
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </div>
      </form>
    </div>
  )
}