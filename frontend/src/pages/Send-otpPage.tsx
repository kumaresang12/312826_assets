import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { send_otp } from '../api-client'

export default function SendOtpPage() {
  const navigate = useNavigate()
  const [phoneNumber, setPhoneNumber] = useState('')
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!phoneNumber.match(/^\+[1-9]\d{1,14}$/)) {
      setToast('Please enter a valid phone number in E.164 format (e.g., +1234567890)')
      return
    }

    setLoading(true)
    try {
      const response = await send_otp({ phone_number: phoneNumber })
      setSessionId(response.session_id)
      setToast('OTP sent successfully! Check your phone.')
      setTimeout(() => {
        navigate('/verify-otp', { state: { sessionId: response.session_id, phoneNumber } })
      }, 2000)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Send OTP</h1>
        <p className="page-subtitle">Enter your phone number to receive a verification code</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Phone Verification</h2>
        </div>
        <div className="card-content">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="phone">Phone Number</label>
              <input
                type="tel"
                id="phone"
                className="form-input"
                placeholder="+1234567890"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                required
              />
              <small style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
                Enter phone number in international format (e.g., +1234567890)
              </small>
            </div>
            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={loading || !phoneNumber}
            >
              {loading ? (
                <>
                  <span className="loading-spinner"></span>
                  Sending...
                </>
              ) : (
                'Send OTP'
              )}
            </button>
          </form>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button 
            onClick={() => setToast(null)}
            style={{ marginLeft: '1rem', background: 'none', border: 'none', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>
      )}
    </div>
  )
}