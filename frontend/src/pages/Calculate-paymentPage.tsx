import { useState } from 'react'
import type { PaymentCalculationResponse } from '../types'
import { calculate_monthly_payment } from '../api-client'

export default function CalculatePaymentPage() {
  const [applicationId, setApplicationId] = useState('')
  const [payment, setPayment] = useState<PaymentCalculationResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleCalculate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!applicationId.trim()) return

    try {
      setLoading(true)
      setError(null)
      const result = await calculate_monthly_payment(applicationId)
      setPayment(result)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Payment Calculator</h1>
        <p className="page-subtitle">Calculate monthly payments for loan applications</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Calculate Payment</h2>
        </div>
        <div className="card-content">
          <form onSubmit={handleCalculate}>
            <div className="form-group">
              <label className="form-label">Application ID</label>
              <input
                type="text"
                className="form-input"
                value={applicationId}
                onChange={(e) => setApplicationId(e.target.value)}
                placeholder="Enter loan application ID"
                required
              />
            </div>
            <button 
              type="submit" 
              className="btn"
              disabled={loading || !applicationId.trim()}
            >
              {loading ? 'Calculating...' : 'Calculate Payment'}
            </button>
          </form>

          {error && (
            <div style={{ 
              marginTop: '1rem', 
              padding: '1rem', 
              background: '#fee2e2', 
              borderRadius: '0.5rem',
              color: 'var(--error)'
            }}>
              {error}
            </div>
          )}

          {payment && (
            <div style={{ 
              marginTop: '2rem', 
              padding: '1.5rem', 
              background: 'var(--background)', 
              borderRadius: '0.75rem'
            }}>
              <h3 style={{ marginBottom: '1rem' }}>Payment Details</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <p style={{ marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Monthly Payment</p>
                  <p style={{ fontSize: '1.5rem', fontWeight: '700', color: 'var(--primary)' }}>
                    ${payment.monthly_payment.toFixed(2)}
                  </p>
                </div>
                <div>
                  <p style={{ marginBottom: '0.5rem', color: 'var(--text-muted)' }}>APR</p>
                  <p style={{ fontSize: '1.5rem', fontWeight: '700' }}>
                    {(payment.apr * 100).toFixed(2)}%
                  </p>
                </div>
                <div>
                  <p style={{ marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Total Payment</p>
                  <p style={{ fontSize: '1.25rem', fontWeight: '600' }}>
                    ${payment.total_payment.toFixed(2)}
                  </p>
                </div>
                <div>
                  <p style={{ marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Total Interest</p>
                  <p style={{ fontSize: '1.25rem', fontWeight: '600' }}>
                    ${payment.total_interest.toFixed(2)}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}