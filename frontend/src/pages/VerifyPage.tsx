import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_farmer, verify_farmer } from '../api-client'
import type { FarmerResponse, VerifyFarmerRequest } from '../types'

function VerifyPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [farmer, setFarmer] = useState<FarmerResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState<VerifyFarmerRequest>({ otp_code: '' })
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    const loadFarmer = async () => {
      setLoading(true)
      try {
        const data = await get_farmer(id)
        setFarmer(data)
      } catch (error) {
        setToast((error as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadFarmer()
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return
    setSubmitting(true)
    try {
      await verify_farmer(id, form)
      setToast('Farmer verified successfully')
      setTimeout(() => navigate('/farmers'), 2000)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="empty-state">
        <div className="loading-spinner"></div>
        <p>Loading farmer details...</p>
      </div>
    )
  }

  if (!farmer) {
    return (
      <div className="empty-state">
        <p>Farmer not found</p>
        <button className="btn btn-primary" onClick={() => navigate('/farmers')}>
          Back to Farmers
        </button>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Verify Farmer</h1>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>
          Back
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Farmer Details</h2>
        </div>
        <div className="card-content">
          <div style={{ marginBottom: '2rem' }}>
            <p><strong>Name:</strong> {farmer.name}</p>
            <p><strong>Phone:</strong> {farmer.phone}</p>
            <p><strong>Location:</strong> {farmer.location}</p>
            <p><strong>Status:</strong> 
              <span className={`pill pill-${farmer.verification_status}`}>
                {farmer.verification_status}
              </span>
            </p>
          </div>

          {farmer.verification_status === 'pending' && (
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">OTP Code *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  maxLength={6}
                  minLength={6}
                  value={form.otp_code}
                  onChange={(e) => setForm({ otp_code: e.target.value })}
                  placeholder="Enter 6-digit OTP"
                />
              </div>
              <button
                type="submit"
                className="btn btn-success"
                disabled={submitting}
              >
                {submitting ? 'Verifying...' : 'Verify Farmer'}
              </button>
            </form>
          )}

          {farmer.verification_status === 'verified' && (
            <div style={{ color: 'var(--success-color)' }}>
              ✓ This farmer has been verified
            </div>
          )}

          {farmer.verification_status === 'rejected' && (
            <div style={{ color: 'var(--danger-color)' }}>
              ✗ This farmer's verification was rejected
            </div>
          )}
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}

export default VerifyPage