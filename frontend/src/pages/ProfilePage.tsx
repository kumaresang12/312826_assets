import { useState, useEffect } from 'react'
import { get_user_profile, update_user_profile } from '../api-client'
import type { User, UpdateUserInput } from '../types'

export default function ProfilePage() {
  const [user, setUser] = useState<User | null>(null)
  const [form, setForm] = useState<UpdateUserInput>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [showPasswordModal, setShowPasswordModal] = useState(false)

  useEffect(() => {
    loadProfile()
  }, [])

  const loadProfile = async () => {
    try {
      const response = await get_user_profile()
      setUser(response)
      setForm({
        username: response.username,
        email: response.email
      })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setSuccess(false)
    
    try {
      const response = await update_user_profile(form)
      setUser(response)
      setSuccess(true)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="loading-state"><span className="spinner"></span> Loading profile...</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">User Profile</h1>
        <p className="page-subtitle">Manage your account settings</p>
      </div>

      {error && <div className="error-state">{error}</div>}
      {success && <div className="toast success">Profile updated successfully!</div>}

      {user && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Profile Information</h2>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Username</label>
              <input
                type="text"
                className="form-input"
                value={form.username || ''}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                required
                minLength={3}
                maxLength={50}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-input"
                value={form.email || ''}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
                maxLength={100}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Account Created</label>
              <div style={{ padding: '0.75rem', background: 'var(--background)', borderRadius: '6px', color: 'var(--text-secondary)' }}>
                {new Date(user.created_at).toLocaleString()}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Last Updated</label>
              <div style={{ padding: '0.75rem', background: 'var(--background)', borderRadius: '6px', color: 'var(--text-secondary)' }}>
                {new Date(user.updated_at).toLocaleString()}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '1rem' }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? <span className="spinner"></span> : 'Update Profile'}
              </button>
              
              <button 
                type="button" 
                className="btn btn-secondary"
                onClick={() => setShowPasswordModal(true)}
              >
                Change Password
              </button>
            </div>
          </form>
        </div>
      )}

      {showPasswordModal && (
        <div className="modal-overlay" onClick={() => setShowPasswordModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Change Password</h3>
              <button className="close-btn" onClick={() => setShowPasswordModal(false)}>×</button>
            </div>
            <p>Password change functionality is available on the Change Password page.</p>
            <div style={{ textAlign: 'right', marginTop: '1rem' }}>
              <button className="btn btn-secondary" onClick={() => setShowPasswordModal(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}