import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { create_submission } from '../api-client'
import { ENROLLMENT_TERM_OPTIONS } from '../types'
import type { CreateSubmissionRequest } from '../types'

export default function RegisterPage() {
  const [form, setForm] = useState<CreateSubmissionRequest>({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    email: '',
    phone: '',
    program_interest: '',
    enrollment_term: 'fall_2024'
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    const savedDraft = localStorage.getItem('student-registration-draft')
    if (savedDraft) {
      try {
        setForm(JSON.parse(savedDraft))
      } catch {
        // ignore invalid JSON
      }
    }
  }, [])

  useEffect(() => {
    const interval = setInterval(() => {
      localStorage.setItem('student-registration-draft', JSON.stringify(form))
    }, 30000)
    return () => clearInterval(interval)
  }, [form])

  const validateField = (name: string, value: string) => {
    const newErrors = { ...errors }
    
    switch (name) {
      case 'email':
        if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          newErrors.email = 'Please enter a valid email address'
        } else {
          delete newErrors.email
        }
        break
      case 'phone':
        if (value && !/^\+?[\d\s\-\(\)]+$/.test(value)) {
          newErrors.phone = 'Please enter a valid phone number'
        } else {
          delete newErrors.phone
        }
        break
      default:
        if (!value.trim()) {
          newErrors[name] = 'This field is required'
        } else {
          delete newErrors[name]
        }
    }
    
    setErrors(newErrors)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validate all fields
    Object.entries(form).forEach(([key, value]) => {
      validateField(key, String(value))
    })
    
    if (Object.keys(errors).length > 0) return
    
    setLoading(true)
    try {
      await create_submission(form)
      localStorage.removeItem('student-registration-draft')
      setToast('Application submitted successfully!')
      setTimeout(() => {
        navigate('/submissions')
      }, 2000)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page">
      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
      
      <div className="page-header">
        <h1 className="page-title">Student Registration</h1>
        <p className="page-subtitle">Submit your application for admission</p>
      </div>
      
      <div className="card">
        <div className="card-body">
          <form onSubmit={handleSubmit} className="form">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">
                  First Name <span className="form-required">*</span>
                </label>
                <input
                  type="text"
                  className={`input ${errors.first_name ? 'error' : ''}`}
                  value={form.first_name}
                  onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                  onBlur={() => validateField('first_name', form.first_name)}
                  required
                />
                {errors.first_name && <div className="form-error">{errors.first_name}</div>}
              </div>
              
              <div className="form-group">
                <label className="form-label">
                  Last Name <span className="form-required">*</span>
                </label>
                <input
                  type="text"
                  className={`input ${errors.last_name ? 'error' : ''}`}
                  value={form.last_name}
                  onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                  onBlur={() => validateField('last_name', form.last_name)}
                  required
                />
                {errors.last_name && <div className="form-error">{errors.last_name}</div>}
              </div>
            </div>
            
            <div className="form-group">
              <label className="form-label">
                Date of Birth <span className="form-required">*</span>
              </label>
              <input
                type="date"
                className={`input ${errors.date_of_birth ? 'error' : ''}`}
                value={form.date_of_birth}
                onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                onBlur={() => validateField('date_of_birth', form.date_of_birth)}
                required
              />
              {errors.date_of_birth && <div className="form-error">{errors.date_of_birth}</div>}
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">
                  Email <span className="form-required">*</span>
                </label>
                <input
                  type="email"
                  className={`input ${errors.email ? 'error' : ''}`}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  onBlur={() => validateField('email', form.email)}
                  required
                />
                {errors.email && <div className="form-error">{errors.email}</div>}
              </div>
              
              <div className="form-group">
                <label className="form-label">
                  Phone <span className="form-required">*</span>
                </label>
                <input
                  type="tel"
                  className={`input ${errors.phone ? 'error' : ''}`}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  onBlur={() => validateField('phone', form.phone)}
                  required
                />
                {errors.phone && <div className="form-error">{errors.phone}</div>}
              </div>
            </div>
            
            <div className="form-group">
              <label className="form-label">
                Program of Interest <span className="form-required">*</span>
              </label>
              <input
                type="text"
                className={`input ${errors.program_interest ? 'error' : ''}`}
                value={form.program_interest}
                onChange={(e) => setForm({ ...form, program_interest: e.target.value })}
                onBlur={() => validateField('program_interest', form.program_interest)}
                placeholder="e.g., Computer Science, Business Administration"
                required
              />
              {errors.program_interest && <div className="form-error">{errors.program_interest}</div>}
            </div>
            
            <div className="form-group">
              <label className="form-label">
                Enrollment Term <span className="form-required">*</span>
              </label>
              <select
                className="select"
                value={form.enrollment_term}
                onChange={(e) => setForm({ ...form, enrollment_term: e.target.value as any })}
                required
              >
                {ENROLLMENT_TERM_OPTIONS.map(term => (
                  <option key={term} value={term}>
                    {term.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </option>
                ))}
              </select>
            </div>
            
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => navigate('/login')} className="btn btn-secondary">
                Back to Login
              </button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? <span className="loading-spinner" /> : 'Submit Application'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}