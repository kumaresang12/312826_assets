import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_guest, checkout_guest } from '../api-client'
import type { Guest, CheckOutRequest, CheckOutResponse } from '../types'

export default function CheckoutPage() {
  const { guestId } = useParams<{ guestId: string }>()
  const navigate = useNavigate()
  const [guest, setGuest] = useState<Guest | null>(null)
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState<CheckOutRequest>({})
  const [submitting, setSubmitting] = useState(false)
  const [checkoutResult, setCheckoutResult] = useState<CheckOutResponse | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (guestId) {
      loadGuest()
    }
  }, [guestId])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadGuest = async () => {
    if (!guestId) return
    try {
      const guestData = await get_guest(guestId)
      setGuest(guestData)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!guestId) return
    setSubmitting(true)
    try {
      const result = await checkout_guest(guestId, form)
      setCheckoutResult(result)
      setToast('Guest checked out successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="page-container">
        <div className="loading">
          <div className="spinner"></div>
          Loading guest...
        </div>
      </div>
    )
  }

  if (!guest) {
    return (
      <div className="page-container">
        <div className="empty-state">
          Guest not found
        </div>
      </div>
    )
  }

  if (checkoutResult) {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">Checkout Complete</h1>
          <button 
            className="btn btn-secondary"
            onClick={() => navigate('/guests')}
          >
            Back to Guests
          </button>
        </div>

        <div className="card">
          <div style={{ padding: '24px' }}>
            <h3 style={{ marginBottom: '16px' }}>Checkout Summary</h3>
            <p><strong>Total Amount:</strong> <span className="currency">${checkoutResult.total_amount.toFixed(2)}</span></p>
            <p><strong>Charges:</strong> {checkoutResult.final_charges.length} items</p>
            {checkoutResult.invoice_id && (
              <p><strong>Invoice ID:</strong> {checkoutResult.invoice_id}</p>
            )}
          </div>
        </div>

        {checkoutResult.final_charges.length > 0 && (
          <div className="card" style={{ marginTop: '24px' }}>
            <div style={{ padding: '24px' }}>
              <h3 style={{ marginBottom: '16px' }}>Final Charges</h3>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Type</th>
                      <th>Description</th>
                      <th>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {checkoutResult.final_charges.map((charge) => (
                      <tr key={charge.id}>
                        <td>{new Date(charge.applied_date).toLocaleDateString()}</td>
                        <td>
                          <span className={`status-pill status-${charge.charge_type}`}>
                            {charge.charge_type}
                          </span>
                        </td>
                        <td>{charge.description}</td>
                        <td className="currency">${charge.amount.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Check Out Guest</h1>
        <button 
          className="btn btn-secondary"
          onClick={() => navigate(-1)}
        >
          Back
        </button>
      </div>

      <div className="card">
        <div style={{ padding: '24px' }}>
          <h3 style={{ marginBottom: '16px' }}>Guest Information</h3>
          <p><strong>Name:</strong> {guest.first_name} {guest.last_name}</p>
          <p><strong>Email:</strong> {guest.email}</p>
          <p><strong>Phone:</strong> {guest.phone || 'Not provided'}</p>
        </div>
      </div>

      <div className="card" style={{ marginTop: '24px' }}>
        <form onSubmit={handleSubmit} style={{ padding: '24px' }}>
          <h3 style={{ marginBottom: '16px' }}>Check-Out Details</h3>
          
          <div className="form-group">
            <label className="form-label">Notes</label>
            <textarea
              className="form-input"
              value={form.notes || ''}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              rows={3}
              placeholder="Optional check-out notes..."
            />
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
            <button 
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate(-1)}
            >
              Cancel
            </button>
            <button 
              type="submit"
              className="btn btn-warning"
              disabled={submitting}
            >
              {submitting ? 'Checking Out...' : 'Check Out'}
            </button>
          </div>
        </form>
      </div>

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  )
}