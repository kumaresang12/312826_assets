import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { register_user, get_roles } from '../api-client'
import type { RegisterRequest, RoleResponse } from '../types'

function RegisterPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState<RegisterRequest>({ email: '', password: '', role_id: '' })
  const [roles, setRoles] = useState<RoleResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    const loadRoles = async () => {
      try {
        const data = await get_roles()
        setRoles(data)
      } catch (e) {
        setToast((e as Error).message)
      }
    }
    loadRoles()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await register_user(form)
      setToast('Registration successful')
      navigate('/login')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-title">Register</h1>
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-group">
            <label className="form-label">Email</label>
            <input
              type="email"
              className="form-input"
              value={form.email}
              onChange={e => setForm(prev => ({ ...prev, email: e.target.value }))}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-input"
              value={form.password}
              onChange={e => setForm(prev => ({ ...prev, password: e.target.value }))}
              minLength={8}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Role</label>
            <select
              className="form-select"
              value={form.role_id}
              onChange={e => setForm(prev => ({ ...prev, role_id: e.target.value }))}
              required
            >
              <option value="">Select a role</option>
              {roles.map(role => (
                <option key={role.id} value={role.id}>{role.name}</option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Registering...' : 'Register'}
          </button>
        </form>
      </div>
      {toast && <div className={`toast ${toast.includes('successful') ? 'toast-success' : 'toast-error'}`}>{toast}</div>}
    </div>
  )
}

export default RegisterPage