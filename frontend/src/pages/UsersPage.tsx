import React, { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { get_user, update_user } from '../api-client'
import type { UserResponse, UserUpdateRequest } from '../types'
import { LEARNING_PACE_OPTIONS } from '../types'

function UsersPage() {
  const { id } = useParams<{ id: string }>()
  const [user, setUser] = useState<UserResponse | null>(null)
  const [editMode, setEditMode] = useState(false)
  const [form, setForm] = useState<UserUpdateRequest>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (id) {
      loadUser()
    }
  }, [id])

  const loadUser = async () => {
    if (!id) return
    
    setLoading(true)
    try {
      const userData = await get_user(id)
      setUser(userData)
      setForm({
        first_name: userData.first_name || '',
        last_name: userData.last_name || '',
        date_of_birth: userData.date_of_birth || '',
        bio: userData.bio || '',
        linkedin_url: userData.linkedin_url || '',
        github_url: userData.github_url || '',
        portfolio_url: userData.portfolio_url || '',
        institution: userData.institution || '',
        program: userData.program || '',
        graduation_year: userData.graduation_year || undefined,
        learning_goals: userData.learning_goals || [],
        learning_pace: userData.learning_pace || undefined,
        language: userData.language || '',
        timezone: userData.timezone || '',
      })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    if (!id) return
    
    setSaving(true)
    try {
      const updatedUser = await update_user(id, form)
      setUser(updatedUser)
      setEditMode(false)
      setToast('Profile updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    if (user) {
      setForm({
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        date_of_birth: user.date_of_birth || '',
        bio: user.bio || '',
        linkedin_url: user.linkedin_url || '',
        github_url: user.github_url || '',
        portfolio_url: user.portfolio_url || '',
        institution: user.institution || '',
        program: user.program || '',
        graduation_year: user.graduation_year || undefined,
        learning_goals: user.learning_goals || [],
        learning_pace: user.learning_pace || undefined,
        language: user.language || '',
        timezone: user.timezone || '',
      })
    }
    setEditMode(false)
  }

  const getAccountStateBadge = (state: string) => {
    const badges = {
      registered: 'badge-gray',
      verified: 'badge-blue',
      onboarding: 'badge-yellow',
      active: 'badge-green',
    }
    return badges[state as keyof typeof badges] || 'badge-gray'
  }

  const getInitials = (firstName?: string | null, lastName?: string | null) => {
    const first = firstName?.charAt(0) || ''
    const last = lastName?.charAt(0) || ''
    return (first + last).toUpperCase() || 'U'
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 'var(--spacing-xl)' }}>
        <div className="loading-spinner" />
      </div>
    )
  }

  if (error) {
    return <div className="error-message">{error}</div>
  }

  if (!user) {
    return <div className="error-message">User not found</div>
  }

  return (
    <div className="container">
      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: 'var(--spacing-md)', background: 'none', border: 'none' }}>×</button>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-lg)' }}>
            <div className="avatar">
              {user.profile_picture_url ? (
                <img src={user.profile_picture_url} alt="Profile" style={{ width: '100%', height: '100%', borderRadius: '50%' }} />
              ) : (
                getInitials(user.first_name, user.last_name)
              )}
            </div>
            <div>
              <h1 className="card-title">
                {user.first_name || user.last_name 
                  ? `${user.first_name || ''} ${user.last_name || ''}`.trim()
                  : 'Profile'
                }
              </h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-md)', marginTop: 'var(--spacing-sm)' }}>
                <span>{user.email}</span>
                <span className={`badge ${getAccountStateBadge(user.account_state)}`}>
                  {user.account_state}
                </span>
              </div>
            </div>
            <div style={{ marginLeft: 'auto' }}>
              {!editMode ? (
                <button className="btn btn-primary" onClick={() => setEditMode(true)}>
                  Edit Profile
                </button>
              ) : (
                <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
                  <button 
                    className="btn btn-primary" 
                    onClick={handleSave}
                    disabled={saving}
                  >
                    {saving ? <span className="loading-spinner" /> : 'Save Changes'}
                  </button>
                  <button className="btn btn-secondary" onClick={handleCancel}>
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">First Name</label>
            {editMode ? (
              <input
                type="text"
                className="input"
                value={form.first_name || ''}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
              />
            ) : (
              <div>{user.first_name || '-'}</div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Last Name</label>
            {editMode ? (
              <input
                type="text"
                className="input"
                value={form.last_name || ''}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
              />
            ) : (
              <div>{user.last_name || '-'}</div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Date of Birth</label>
            {editMode ? (
              <input
                type="date"
                className="input"
                value={form.date_of_birth || ''}
                onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
              />
            ) : (
              <div>{user.date_of_birth || '-'}</div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Institution</label>
            {editMode ? (
              <input
                type="text"
                className="input"
                value={form.institution || ''}
                onChange={(e) => setForm({ ...form, institution: e.target.value })}
              />
            ) : (
              <div>{user.institution || '-'}</div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Program</label>
            {editMode ? (
              <input
                type="text"
                className="input"
                value={form.program || ''}
                onChange={(e) => setForm({ ...form, program: e.target.value })}
              />
            ) : (
              <div>{user.program || '-'}</div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Graduation Year</label>
            {editMode ? (
              <input
                type="number"
                className="input"
                min="1950"
                max="2050"
                value={form.graduation_year || ''}
                onChange={(e) => setForm({ ...form, graduation_year: e.target.value ? Number(e.target.value) : undefined })}
              />
            ) : (
              <div>{user.graduation_year || '-'}</div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Learning Pace</label>
            {editMode ? (
              <select
                className="select"
                value={form.learning_pace || ''}
                onChange={(e) => setForm({ ...form, learning_pace: e.target.value as typeof form.learning_pace })}
              >
                <option value="">Select pace</option>
                {LEARNING_PACE_OPTIONS.map((pace) => (
                  <option key={pace} value={pace}>{pace}</option>
                ))}
              </select>
            ) : (
              <div>{user.learning_pace || '-'}</div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Language</label>
            {editMode ? (
              <input
                type="text"
                className="input"
                value={form.language || ''}
                onChange={(e) => setForm({ ...form, language: e.target.value })}
              />
            ) : (
              <div>{user.language || '-'}</div>
            )}
          </div>

          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="form-label">Bio</label>
            {editMode ? (
              <textarea
                className="input"
                rows={4}
                value={form.bio || ''}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
              />
            ) : (
              <div>{user.bio || '-'}</div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">LinkedIn URL</label>
            {editMode ? (
              <input
                type="url"
                className="input"
                value={form.linkedin_url || ''}
                onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })}
              />
            ) : (
              <div>
                {user.linkedin_url ? (
                  <a href={user.linkedin_url} target="_blank" rel="noopener noreferrer">
                    {user.linkedin_url}
                  </a>
                ) : '-'}
              </div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">GitHub URL</label>
            {editMode ? (
              <input
                type="url"
                className="input"
                value={form.github_url || ''}
                onChange={(e) => setForm({ ...form, github_url: e.target.value })}
              />
            ) : (
              <div>
                {user.github_url ? (
                  <a href={user.github_url} target="_blank" rel="noopener noreferrer">
                    {user.github_url}
                  </a>
                ) : '-'}
              </div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Portfolio URL</label>
            {editMode ? (
              <input
                type="url"
                className="input"
                value={form.portfolio_url || ''}
                onChange={(e) => setForm({ ...form, portfolio_url: e.target.value })}
              />
            ) : (
              <div>
                {user.portfolio_url ? (
                  <a href={user.portfolio_url} target="_blank" rel="noopener noreferrer">
                    {user.portfolio_url}
                  </a>
                ) : '-'}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default UsersPage