import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_order, get_order_events, update_order } from '../api-client'
import type { OrderResponse, OrderEventResponse, UpdateOrderRequest } from '../types'

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [order, setOrder] = useState<OrderResponse | null>(null)
  const [events, setEvents] = useState<OrderEventResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [form, setForm] = useState<UpdateOrderRequest>({})

  useEffect(() => {
    if (!id) return
    loadData()
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadData = async () => {
    if (!id) return
    
    try {
      setLoading(true)
      const [orderData, eventsData] = await Promise.all([
        get_order(id),
        get_order_events(id)
      ])
      setOrder(orderData)
      setEvents(eventsData.data)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return

    setUpdating(true)
    try {
      await update_order(id, form)
      setShowEditModal(false)
      setForm({})
      loadData()
      setToast('Order updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setUpdating(false)
    }
  }

  const getStatusClass = (status: string) => {
    const statusMap: Record<string, string> = {
      'PENDING_PAYMENT': 'status-pending',
      'PAYMENT_AUTHORIZED': 'status-authorized',
      'CONFIRMED': 'status-confirmed',
      'PARTIALLY_SHIPPED': 'status-shipped',
      'SHIPPED': 'status-shipped',
      'COMPLETED': 'status-completed',
      'PAYMENT_FAILED': 'status-failed',
      'CANCELLED': 'status-cancelled',
      'SUCCESS': 'status-completed',
      'FAILED': 'status-failed',
      'PENDING': 'status-pending'
    }
    return statusMap[status] || ''
  }

  const getEventIcon = (eventType: string, status: string) => {
    if (status === 'FAILED') return '✗'
    if (status === 'PENDING') return '⏳'
    
    const iconMap: Record<string, string> = {
      'ORDER_CREATED': '📝',
      'PAYMENT_AUTHORIZED': '💳',
      'INVENTORY_RESERVED': '📦',
      'PAYMENT_CAPTURED': '✅',
      'INVENTORY_ALLOCATED': '🏪',
      'ORDER_CONFIRMED': '✓',
      'SHIPMENT_DISPATCHED': '🚚',
      'ORDER_DELIVERED': '📍',
      'PAYMENT_FAILED': '❌',
      'ORDER_CANCELLED': '🚫'
    }
    return iconMap[eventType] || '📄'
  }

  if (loading) {
    return <div className="loading">Loading order details...</div>
  }

  if (error || !order) {
    return (
      <div className="error">
        <p>{error || 'Order not found'}</p>
        <button className="btn btn-primary" onClick={() => navigate('/orders')}>
          Back to Orders
        </button>
      </div>
    )
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Order {order.order_number}</h1>
          <p className="page-description">Order details and event timeline</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/orders')}>
            ← Back
          </button>
          {order.status !== 'CANCELLED' && order.status !== 'COMPLETED' && (
            <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>
              Edit Status
            </button>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Order Information</h2>
            <span className={`status-pill ${getStatusClass(order.status)}`}>
              {order.status.replace('_', ' ')}
            </span>
          </div>
          <div className="card-content">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
              <div>
                <h3 style={{ marginBottom: '12px', fontSize: '16px', fontWeight: 600 }}>Customer Details</h3>
                <p><strong>Email:</strong> {order.customer_email}</p>
                <p><strong>Phone:</strong> {order.customer_phone}</p>
              </div>
              <div>
                <h3 style={{ marginBottom: '12px', fontSize: '16px', fontWeight: 600 }}>Order Details</h3>
                <p><strong>Total Amount:</strong> ${order.total_amount.toFixed(2)}</p>
                <p><strong>Created:</strong> {new Date(order.created_at).toLocaleString()}</p>
                <p><strong>Updated:</strong> {new Date(order.updated_at).toLocaleString()}</p>
                {order.tracking_number && (
                  <p><strong>Tracking:</strong> {order.tracking_number}</p>
                )}
              </div>
            </div>

            <div style={{ marginBottom: '24px' }}>
              <h3 style={{ marginBottom: '12px', fontSize: '16px', fontWeight: 600 }}>Shipping Address</h3>
              <p>{order.shipping_address.street}</p>
              <p>{order.shipping_address.city}, {order.shipping_address.state} {order.shipping_address.postal_code}</p>
              <p>{order.shipping_address.country}</p>
            </div>

            <div>
              <h3 style={{ marginBottom: '12px', fontSize: '16px', fontWeight: 600 }}>Order Items</h3>
              <table className="table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Quantity</th>
                    <th>Unit Price</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item, index) => (
                    <tr key={index}>
                      <td>{item.product_name}</td>
                      <td>{item.quantity}</td>
                      <td>${item.unit_price.toFixed(2)}</td>
                      <td>${item.total_price.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {order.notes && (
              <div style={{ marginTop: '24px' }}>
                <h3 style={{ marginBottom: '12px', fontSize: '16px', fontWeight: 600 }}>Notes</h3>
                <p>{order.notes}</p>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Event Timeline</h2>
          </div>
          <div className="card-content">
            {events.length === 0 ? (
              <p className="empty-state">No events recorded</p>
            ) : (
              <div className="timeline">
                {events.map(event => (
                  <div key={event.id} className="timeline-item">
                    <div className={`timeline-icon ${getStatusClass(event.status)}`}>
                      {getEventIcon(event.event_type, event.status)}
                    </div>
                    <div className="timeline-content">
                      <div className="timeline-title">
                        {event.event_type.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase())}
                      </div>
                      <div className="timeline-time">
                        {new Date(event.created_at).toLocaleString()}
                      </div>
                      <span className={`status-pill ${getStatusClass(event.status)}`} style={{ fontSize: '10px', marginTop: '4px' }}>
                        {event.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Update Order Status</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleUpdateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-input"
                    value={form.status || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value === 'CANCELLED' ? 'CANCELLED' : undefined }))}
                  >
                    <option value="">Select status...</option>
                    <option value="CANCELLED">Cancel Order</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-input"
                    value={form.notes || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
                    rows={3}
                    placeholder="Add update notes..."
                  />
                </div>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={updating}>
                  {updating ? 'Updating...' : 'Update Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </>
  )
}