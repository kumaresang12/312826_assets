import { useState } from 'react'
import { verify_customer_otp } from '../api-client'
import type { OTPVerifyRequest } from '../types'
import { OTP_CHANNEL_OPTIONS } from '../types'

export default function VerifyOtpPage() {
  const [form, setForm] = useState<OTPVerifyRequest & { customer_id: string }>({
    customer_id: '',
    otp: '',
    channel: 'sms'
  })
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      const response = await verify_customer_otp(form.customer_id, {
        otp: form.otp,
        channel: form.channel
      })
      setResult(`OTP verified successfully for customer: ${response.name}`)
      setForm({ customer_id: '', otp: '', channel: 'sms' })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Verify OTP</h1>
      </div>

      {error && (
        <div className="error-message">
          {error}
          <button onClick={() => setError(null)} style={{ float: 'right' }}>×</button>
        </div>
      )}

      {result && (
        <div style={{ 
          background: '#d1fae5', 
          color: '#065f46', 
          padding: '0.75rem 1rem', 
          borderRadius: '0.375rem', 
          marginBottom: '1rem' 
        }}>
          {result}
          <button onClick={() => setResult(null)} style={{ float: 'right' }}>×</button>
        </div>
      )}

      <div style={{ background: 'var(--white)', padding: '2rem', borderRadius: '0.5rem', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)' }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Customer ID *</label>
            <input
              type="text"
              className="form-input"
              required
              placeholder="Enter customer UUID"
              value={form.customer_id}
              onChange={(e) => setForm({ ...form, customer_id: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">OTP Code *</label>
            <input
              type="text"
              className="form-input"
              required
              maxLength={6}
              placeholder="Enter 6-digit OTP"
              value={form.otp}
              onChange={(e) => setForm({ ...form, otp: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Channel *</label>
            <div className="radio-group">
              {OTP_CHANNEL_OPTIONS.map(channel => (
                <div key={channel} className="radio-item">
                  <input
                    type="radio"
                    id={channel}
                    name="channel"
                    value={channel}
                    checked={form.channel === channel}
                    onChange={(e) => setForm({ ...form, channel: e.target.value as 'sms' | 'email' })}
                  />
                  <label htmlFor={channel}>{channel.toUpperCase()}</label>
                </div>
              ))}
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting ? 'Verifying...' : 'Verify OTP'}
          </button>
        </form>
      </div>
    </div>
  )
}