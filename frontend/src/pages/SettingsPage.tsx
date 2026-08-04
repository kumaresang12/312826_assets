import React, { useState, useEffect } from 'react'
import type { SettingsResponse, SettingsRequest } from '../types'
import { get_settings, update_settings } from '../api-client'

function SettingsPage() {
  const [settings, setSettings] = useState<SettingsResponse | null>(null)
  const [form, setForm] = useState<SettingsRequest>({
    attendance_deadline: '18:00',
    default_class_size: 45,
    academic_year: '2024-2025',
    school_name: ''
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const loadSettings = async () => {
    try {
      setLoading(true)
      const data = await get_settings()
      setSettings(data)
      setForm({
        attendance_deadline: data.attendance_deadline,
        default_class_size: data.default_class_size,
        academic_year: data.academic_year,
        school_name: data.school_name || ''
      })
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSettings()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      setSaving(true)
      const updated = await update_settings(form)
      setSettings(updated)
      setToast('Settings updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="loading"><div className="spinner"></div></div>
  if (error) return <div className="error">Error: {error}</div>

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">Configure system preferences</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">System Settings</h2>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="card-content">
            <div className="form-group">
              <label className="form-label">School Name</label>
              <input
                type="text"
                className="form-input"
                value={form.school_name}
                onChange={(e) => setForm({ ...form, school_name: e.target.value })}
                placeholder="Enter school name"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Academic Year *</label>
              <input
                type="text"
                className="form-input"
                value={form.academic_year}
                onChange={(e) => setForm({ ...form, academic_year: e.target.value })}
                pattern="^[0-9]{4}-[0-9]{4}$"
                placeholder="2024-2025"
                required
              />
              <small style={{ color: 'var(--gray-500)', fontSize: '12px' }}>
                Format: YYYY-YYYY (e.g., 2024-2025)
              </small>
            </div>

            <div className="form-group">
              <label className="form-label">Attendance Deadline *</label>
              <input
                type="time"
                className="form-input"
                value={form.attendance_deadline}
                onChange={(e) => setForm({ ...form, attendance_deadline: e.target.value })}
                required
              />
              <small style={{ color: 'var(--gray-500)', fontSize: '12px' }}>
                Time after which attendance cannot be marked
              </small>
            </div>

            <div className="form-group">
              <label className="form-label">Default Class Size *</label>
              <input
                type="number"
                className="form-input"
                value={form.default_class_size}
                onChange={(e) => setForm({ ...form, default_class_size: Number(e.target.value) })}
                min={1}
                max={100}
                required
              />
              <small style={{ color: 'var(--gray-500)', fontSize: '12px' }}>
                Maximum number of students per class (1-100)
              </small>
            </div>

            {settings && (
              <div className="form-group">
                <label className="form-label">Last Updated</label>
                <div style={{ 
                  padding: '12px 16px', 
                  background: 'var(--gray-50)', 
                  borderRadius: 'var(--border-radius)',
                  color: 'var(--gray-600)'
                }}>
                  {new Date(settings.updated_at).toLocaleString()}
                </div>
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'error' : ''}`}>
          {toast}
        </div>
      )}
    </div>
  )
}

export default SettingsPage