import React, { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { verify_otp } from '../api-client'

export default function VerifyOtpPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [otpCode, setOtpCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [countdown, setCountdown] = useState(300)

  const sessionId = location.state?.sessionId
  const phoneNumber = location.state?.phoneNumber

  useEffect(() => {
    if (!sessionId) {
      navigate('/send-otp')
      return
    }

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          setToast('OTP expired. Please request a new one.')
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [sessionId, navigate])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!otpCode.match(/^\d{6}$/)) {
      setToast('Please enter a valid 6-digit OTP code')
      return
    }

    setLoading(true)
    try {
      const response = await verify_otp({
        session_id: sessionId,
        otp_code: otpCode
      })
      
      if (response.verified) {
        setToast('OTP verified successfully!')
        localStorage.setItem('verificationToken', response.verification_token)
        setTimeout(() => {
          navigate('/customers')
        }, 1500)
      } else {
        setToast('Invalid OTP code. Please try again.')
      }
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Verify OTP</h1>
        <p className="page-subtitle">
          Enter the 6-digit code sent to {phoneNumber}
        </p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">OTP Verification</h2>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            Expires in: {formatTime(countdown)}
          </div>
        </div>
        <div className="card-content">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="otp">Verification Code</label>
              <input
                type="text"
                id="otp"
                className="form-input"
                placeholder="123456"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                style={{ 
                  fontSize: '1.25rem', 
                  letterSpacing: '0.2em', 
                  textAlign: 'center' 
                }}
                required
              />
            </div>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button 
                type="button" 
                className="btn btn-secondary"
                onClick={() => navigate('/send-otp')}
              >
                Back
              </button>
              <button 
                type="submit" 
                className="btn btn-primary"
                disabled={loading || otpCode.length !== 6 || countdown === 0}
              >
                {loading ? (
                  <>
                    <span className="loading-spinner"></span>
                    Verifying...
                  </>
                ) : (
                  'Verify OTP'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {countdown === 0 && (
        <div className="card" style={{ marginTop: '1rem', borderColor: 'var(--warning-color)' }}>
          <div className="card-content">
            <p style={{ color: 'var(--warning-color)', textAlign: 'center' }}>
              OTP has expired. Please request a new verification code.
            </p>
            <button 
              className="btn btn-primary"
              onClick={() => navigate('/send-otp')}
              style={{ width: '100%', marginTop: '1rem' }}
            >
              Request New OTP
            </button>
          </div>
        </div>
      )}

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