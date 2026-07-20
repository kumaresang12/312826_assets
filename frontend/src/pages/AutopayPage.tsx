import { useState } from 'react'
import { setup_autopay } from '../api-client'
import type { AutopayRequest, AutopayResponse } from '../types'
import { PAYMENT_METHOD_OPTIONS } from '../types'

function AutopayPage() {
  const [form, setForm] = useState<AutopayRequest>({
    application_id: '',
    payment_method: 'ach',
    payment_day: 15,
    payment_source: {}
  })
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<AutopayResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    setLoading(true)
    setError(null)
    setResult(null)
    
    try {
      const response = await setup_autopay(form)
      setResult(response)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setForm({
      application_id: '',
      payment_method: 'ach',
      payment_day: 15,
      payment_source: {}
    })
    setResult(null)
    setError(null)
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Autopay Setup</h1>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Set Up Automatic Payments</h2>
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label required">Application ID</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Enter application ID"
                  value={form.application_id}
                  onChange={(e) => setForm({...form, application_id: e.target.value})}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label required">Payment Method</label>
                <select
                  className="form-select"
                  value={form.payment_method}
                  onChange={(e) => setForm({...form, payment_method: e.target.value as any})}
                  required
                >
                  {PAYMENT_METHOD_OPTIONS.map(method => (
                    <option key={method} value={method}>{method}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label required">Payment Day of Month</label>
                <input
                  type="number"
                  className="form-input"
                  min="1"
                  max="28"
                  value={form.payment_day}
                  onChange={(e) => setForm({...form, payment_day: Number(e.target.value)})}
                  required
                />
                <small style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>
                  Day of the month (1-28) when automatic payments will be processed
                </small>
              </div>

              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label required">Payment Source Details</label>
                <textarea
                  className="form-input"
                  rows={4}
                  placeholder="Enter payment source details (JSON format)"
                  value={JSON.stringify(form.payment_source, null, 2)}
                  onChange={(e) => {
                    try {
                      const parsed = JSON.parse(e.target.value)
                      setForm({...form, payment_source: parsed})
                    } catch {
                      // Invalid JSON, keep current value
                    }
                  }}
                  required
                />
                <small style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>
                  Example for ACH: {"{"}"account_number": "123456789", "routing_number": "021000021", "account_type": "checking"{"}"}
                  <br />
                  Example for Credit Card: {"{"}"card_number": "4111111111111111", "exp_month": "12", "exp_year": "25", "cvv": "123"{"}"}
                </small>
              </div>
            </div>

            <div style={{ marginTop: '24px' }}>
              <button 
                type="submit" 
                className="btn btn-primary"
                disabled={loading || !form.application_id.trim()}
                style={{ marginRight: '12px' }}
              >
                {loading ? 'Setting up...' : 'Setup Autopay'}
              </button>
              
              <button 
                type="button" 
                className="btn btn-secondary"
                onClick={resetForm}
              >
                Clear Form
              </button>
            </div>
          </form>

          {error && (
            <div className="error">
              {error}
            </div>
          )}

          {result && (
            <div className="card" style={{ marginTop: '24px' }}>
              <div className="card-header">
                <h3 className="card-title">Autopay Setup Complete</h3>
              </div>
              <div className="card-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Autopay ID</label>
                    <div>{result.id}</div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Application ID</label>
                    <div>{result.application_id}</div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Payment Method</label>
                    <div>{result.payment_method}</div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Payment Day</label>
                    <div>{result.payment_day}</div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <div>
                      <span className={`status-pill status-${result.status}`}>
                        {result.status}
                      </span>
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Next Payment Date</label>
                    <div>{new Date(result.next_payment_date).toLocaleDateString()}</div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Created</label>
                    <div>{new Date(result.created_at).toLocaleString()}</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default AutopayPage