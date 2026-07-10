import React, { useState, useEffect } from 'react'
import { get_current_user } from '../api-client'
import type { User } from '../types'

export default function MePage() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const loadUser = async () => {
      try {
        const userData = await get_current_user()
        setUser(userData)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }
    
    loadUser()
  }, [])

  if (loading) {
    return <div className="loading">Loading profile...</div>
  }

  if (error) {
    return <div className="error">{error}</div>
  }

  if (!user) {
    return <div className="error">User not found</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Profile</h1>
      </div>

      <div className="card">
        <div className="card-header">User Information</div>
        <div className="card-body">
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">First Name</label>
              <div className="form-input" style={{ backgroundColor: 'var(--gray-50)' }}>
                {user.first_name}
              </div>
            </div>
            
            <div className="form-group">
              <label className="form-label">Last Name</label>
              <div className="form-input" style={{ backgroundColor: 'var(--gray-50)' }}>
                {user.last_name}
              </div>
            </div>
            
            <div className="form-group">
              <label className="form-label">Email</label>
              <div className="form-input" style={{ backgroundColor: 'var(--gray-50)' }}>
                {user.email}
              </div>
            </div>
            
            <div className="form-group">
              <label className="form-label">Role</label>
              <div className="form-input" style={{ backgroundColor: 'var(--gray-50)' }}>
                {user.role}
              </div>
            </div>
            
            <div className="form-group">
              <label className="form-label">Phone</label>
              <div className="form-input" style={{ backgroundColor: 'var(--gray-50)' }}>
                {user.phone || 'Not provided'}
              </div>
            </div>
            
            <div className="form-group">
              <label className="form-label">Status</label>
              <div className="form-input" style={{ backgroundColor: 'var(--gray-50)' }}>
                <span className={`badge ${user.is_active ? 'badge-success' : 'badge-error'}`}>
                  {user.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}