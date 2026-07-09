import { useState } from 'react'
import { resend_customer_otp } from '../api-client'
import type { OTPResendRequest } from '../types'
import { OTP_CHANNEL_OPTIONS } from '../types'

export default function ResendOtpPage() {
  const [form, setForm] = useState<OTPResendRequest & { customer_id: string }>({
    customer_id: '',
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
      const response = await resend_customer_otp(form.customer_id, {
        channel: form.channel
      })
      setResult(`${response.message}. Next retry at: ${new Date(response.next_retry_at).toLocaleString()}`)
      setForm({ customer_id: '', channel: 'sms' })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Resend OTP</h1>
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
            {submitting ? 'Sending...' : 'Resend OTP'}
          </button>
        </form>
      </div>
    </div>
  )
}