import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_procurement_order, accept_procurement_order } from '../api-client'
import type { ProcurementOrderResponse } from '../types'

function AcceptPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [order, setOrder] = useState<ProcurementOrderResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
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

  const handleAccept = async () => {
    if (!id || !order) return
    if (!window.confirm('Are you sure you want to accept this order?')) return
    setSubmitting(true)
    try {
      await accept_procurement_order(id)
      setToast('Order accepted successfully')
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
        <h1 className="page-title">Accept Order</h1>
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
            {order.delivery_location && (
              <p><strong>Delivery Location:</strong> {order.delivery_location}</p>
            )}
            {order.delivery_date && (
              <p><strong>Delivery Date:</strong> {new Date(order.delivery_date).toLocaleDateString('en-IN')}</p>
            )}
            {order.notes && (
              <p><strong>Notes:</strong> {order.notes}</p>
            )}
          </div>

          {order.status === 'pending' && (
            <button
              className="btn btn-success"
              onClick={handleAccept}
              disabled={submitting}
            >
              {submitting ? 'Accepting Order...' : 'Accept Order'}
            </button>
          )}

          {order.status === 'accepted' && (
            <div style={{ color: 'var(--success-color)' }}>
              ✓ This order has been accepted
            </div>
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

export default AcceptPage