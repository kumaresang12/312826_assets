import React, { useState, useEffect } from 'react'
import { get_student_profile, create_student_profile, update_student_profile } from '../api-client'
import type { StudentProfileRequest, StudentProfileResponse } from '../types'
import { EDUCATION_LEVEL_OPTIONS } from '../types'

export default function ProfilePage() {
  const [profile, setProfile] = useState<StudentProfileResponse | null>(null)
  const [form, setForm] = useState<StudentProfileRequest>({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    phone: '',
    address: '',
    previous_education_level: 'high_school',
    previous_institution: '',
    gpa: undefined,
    work_experience_years: undefined
  })
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const loadProfile = async () => {
    setLoading(true)
    try {
      const data = await get_student_profile()
      setProfile(data)
      setForm({
        first_name: data.first_name,
        last_name: data.last_name,
        date_of_birth: data.date_of_birth,
        phone: data.phone,
        address: data.address,
        previous_education_level: data.previous_education_level,
        previous_institution: data.previous_institution || '',
        gpa: data.gpa || undefined,
        work_experience_years: data.work_experience_years || undefined
      })
    } catch (err) {
      console.log('No profile found, creating new one')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProfile()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    
    try {
      const cleanForm = {
        ...form,
        previous_institution: form.previous_institution || undefined,
        gpa: form.gpa || undefined,
        work_experience_years: form.work_experience_years || undefined
      }
      
      if (profile) {
        await update_student_profile(cleanForm)
        setToast('Profile updated successfully')
      } else {
        await create_student_profile(cleanForm)
        setToast('Profile created successfully')
      }
      
      loadProfile()
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  if (loading) {
    return <div className="loading">Loading profile...</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Student Profile</h1>
      </div>
      
      {toast && <div className={`toast ${toast.includes('successfully') ? '' : 'error'}`}>{toast}</div>}
      
      <div className="card">
        <h2 className="card-title">Personal Information</h2>
        
        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">First Name *</label>
              <input
                type="text"
                className="form-input"
                value={form.first_name}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                required
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">Last Name *</label>
              <input
                type="text"
                className="form-input"
                value={form.last_name}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                required
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">Date of Birth *</label>
              <input
                type="date"
                className="form-input"
                value={form.date_of_birth}
                onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                required
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">Phone *</label>
              <input
                type="tel"
                className="form-input"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                required
              />
            </div>
          </div>
          
          <div className="form-group">
            <label className="form-label">Address *</label>
            <textarea
              className="form-textarea"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              required
            />
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Previous Education Level *</label>
              <select
                className="form-select"
                value={form.previous_education_level}
                onChange={(e) => setForm({ ...form, previous_education_level: e.target.value as any })}
                required
              >
                {EDUCATION_LEVEL_OPTIONS.map(level => (
                  <option key={level} value={level}>
                    {level.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </option>
                ))}
              </select>
            </div>
            
            <div className="form-group">
              <label className="form-label">Previous Institution</label>
              <input
                type="text"
                className="form-input"
                value={form.previous_institution}
                onChange={(e) => setForm({ ...form, previous_institution: e.target.value })}
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">GPA</label>
              <input
                type="number"
                className="form-input"
                step="0.01"
                min="0"
                max="4"
                value={form.gpa || ''}
                onChange={(e) => setForm({ ...form, gpa: e.target.value ? Number(e.target.value) : undefined })}
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">Work Experience (Years)</label>
              <input
                type="number"
                className="form-input"
                min="0"
                value={form.work_experience_years || ''}
                onChange={(e) => setForm({ ...form, work_experience_years: e.target.value ? Number(e.target.value) : undefined })}
              />
            </div>
          </div>
          
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      </div>
    </div>
  )
}