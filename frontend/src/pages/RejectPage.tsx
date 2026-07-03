import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_procurement_order, reject_procurement_order } from '../api-client'
import type { ProcurementOrderResponse, RejectOrderRequest } from '../types'

function RejectPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [order, setOrder] = useState<ProcurementOrderResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState<RejectOrderRequest>({ reason: '' })
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    const loadOrder = async () => {
      setLoading(true)
      try {
        const data = await get_procurement_order(id)
        setOrder(data)
      } catch (error) {
        setToast((error as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadOrder()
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
      await reject_procurement_order(id, form)
      setToast('Order rejected successfully')
      setTimeout(() => navigate('/orders'), 2000)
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
        <p>Loading order details...</p>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="empty-state">
        <p>Order not found</p>
        <button className="btn btn-primary" onClick={() => navigate('/orders')}>
          Back to Orders
        </button>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Reject Order</h1>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>
          Back
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Order Details</h2>
        </div>
        <div className="card-content">
          <div style={{ marginBottom: '2rem' }}>
            <p><strong>Order Number:</strong> {order.order_number}</p>
            <p><strong>Crop Type:</strong> {order.crop_type}</p>
            <p><strong>Farmer:</strong> {order.farmer_name}</p>
            <p><strong>Quantity:</strong> {order.quantity_requested.toLocaleString('en-IN')} kg</p>
            <p><strong>Price per kg:</strong> ₹{order.offered_price_per_kg.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
            <p><strong>Total Amount:</strong> ₹{order.total_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
            <p><strong>Status:</strong> 
              <span className={`pill pill-${order.status}`}>
                {order.status}
              </span>
            </p>
          </div>

          {order.status === 'pending' && (
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Rejection Reason *</label>
                <textarea
                  className="form-textarea"
                  required
                  maxLength={500}
                  value={form.reason}
                  onChange={(e) => setForm({ reason: e.target.value })}
                  placeholder="Please provide a detailed reason for rejecting this order"
                />
              </div>
              <button
                type="submit"
                className="btn btn-danger"
                disabled={submitting}
              >
                {submitting ? 'Rejecting Order...' : 'Reject Order'}
              </button>
            </form>
          )}

          {order.status === 'rejected' && (
            <div style={{ color: 'var(--danger-color)' }}>
              ✗ This order was rejected
              {order.rejection_reason && (
                <div style={{ marginTop: '0.5rem', fontStyle: 'italic' }}>
                  Reason: {order.rejection_reason}
                </div>
              )}
            </div>
          )}

          {order.status !== 'pending' && order.status !== 'rejected' && (
            <div style={{ color: 'var(--gray-600)' }}>
              This order cannot be rejected in its current status: {order.status}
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

export default RejectPage