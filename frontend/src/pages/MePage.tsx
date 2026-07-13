import React, { useState, useEffect } from 'react'
import { get_current_user } from '../api-client'
import type { UserResponse } from '../types'

function MePage() {
  const [user, setUser] = useState<UserResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    const loadUser = async () => {
      try {
        const data = await get_current_user()
        setUser(data)
      } catch (e) {
        setToast((e as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadUser()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  if (loading) {
    return <div className="loading">Loading profile...</div>
  }

  if (!user) {
    return <div className="empty-state">Failed to load profile</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Profile</h1>
      </div>
      <div className="card">
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">User ID</label>
            <div className="form-input" style={{ background: '#f3f4f6' }}>{user.id}</div>
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <div className="form-input" style={{ background: '#f3f4f6' }}>{user.email}</div>
          </div>
          <div className="form-group">
            <label className="form-label">Role ID</label>
            <div className="form-input" style={{ background: '#f3f4f6' }}>{user.role_id}</div>
          </div>
          <div className="form-group">
            <label className="form-label">Created</label>
            <div className="form-input" style={{ background: '#f3f4f6' }}>{new Date(user.created_at).toLocaleString()}</div>
          </div>
          <div className="form-group">
            <label className="form-label">Updated</label>
            <div className="form-input" style={{ background: '#f3f4f6' }}>{new Date(user.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>
      {toast && <div className="toast toast-error">{toast}</div>}
    </div>
  )
}

export default MePage