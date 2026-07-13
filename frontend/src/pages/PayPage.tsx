import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { pay_bill } from '../api-client'
import type { PaymentCreate, PaymentMethod } from '../types'
import { PAYMENT_METHOD_OPTIONS } from '../types'

export default function PayPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  
  const [paymentForm, setPaymentForm] = useState<PaymentCreate>({
    amount: 0,
    payment_method: 'cash',
    reference_number: '',
    notes: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return

    setLoading(true)
    setError(null)

    try {
      await pay_bill(id, paymentForm)
      navigate('/billing')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Process Payment</h1>
        <button className="btn btn-secondary" onClick={() => navigate('/billing')}>
          Back to Bills
        </button>
      </div>

      <div className="card" style={{ maxWidth: '600px' }}>
        <div className="card-header">
          <h2 className="card-title">Payment Details</h2>
        </div>
        
        <div className="card-content">
          {error && <div className="error">Error: {error}</div>}
          
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Amount *</label>
              <input
                type="number"
                step="0.01"
                className="form-control"
                required
                value={paymentForm.amount}
                onChange={(e) => setPaymentForm({ ...paymentForm, amount: Number(e.target.value) })}
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">Payment Method *</label>
              <select
                className="form-control"
                required
                value={paymentForm.payment_method}
                onChange={(e) => setPaymentForm({ ...paymentForm, payment_method: e.target.value as PaymentMethod })}
              >
                {PAYMENT_METHOD_OPTIONS.map(method => (
                  <option key={method} value={method}>{method}</option>
                ))}
              </select>
            </div>
            
            <div className="form-group">
              <label className="form-label">Reference Number</label>
              <input
                type="text"
                className="form-control"
                value={paymentForm.reference_number}
                onChange={(e) => setPaymentForm({ ...paymentForm, reference_number: e.target.value })}
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea
                className="textarea"
                value={paymentForm.notes}
                onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                placeholder="Payment notes"
              />
            </div>
            
            <div className="form-actions">
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={() => navigate('/billing')}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="btn btn-primary"
                disabled={loading}
              >
                {loading ? 'Processing...' : 'Process Payment'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}