import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_orders, create_order, update_order } from '../api-client'
import type { OrderResponse, OrderListParams, CreateOrderRequest } from '../types'
import { ORDER_STATUS_OPTIONS } from '../types'

export default function OrdersPage() {
  const navigate = useNavigate()
  const [orders, setOrders] = useState<OrderResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [creating, setCreating] = useState(false)
  const [cancelling, setCancelling] = useState<string | null>(null)
  const [filters, setFilters] = useState<OrderListParams>({})
  const [form, setForm] = useState<CreateOrderRequest>({
    customer_email: '',
    customer_phone: '',
    shipping_address: {
      street: '',
      city: '',
      state: '',
      postal_code: '',
      country: ''
    },
    items: [{ product_id: '', quantity: 1 }]
  })

  const loadOrders = async (params: OrderListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_orders(params)
      setOrders(response.data)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadOrders(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof OrderListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value
    }))
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreating(true)
    try {
      await create_order(form)
      setShowCreateModal(false)
      setForm({
        customer_email: '',
        customer_phone: '',
        shipping_address: {
          street: '',
          city: '',
          state: '',
          postal_code: '',
          country: ''
        },
        items: [{ product_id: '', quantity: 1 }]
      })
      loadOrders(filters)
      setToast('Order created successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setCreating(false)
    }
  }

  const handleCancel = async (orderId: string) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return
    
    setCancelling(orderId)
    try {
      await update_order(orderId, { status: 'CANCELLED' })
      loadOrders(filters)
      setToast('Order cancelled successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setCancelling(null)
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
      'CANCELLED': 'status-cancelled'
    }
    return statusMap[status] || ''
  }

  const columns: Column<OrderResponse>[] = [
    {
      key: 'order_number',
      header: 'Order Number',
      render: (value, row) => (
        <button 
          className="btn btn-secondary btn-sm"
          onClick={() => navigate(`/orders/${row.id}`)}
        >
          {String(value)}
        </button>
      )
    },
    { key: 'customer_email', header: 'Customer Email' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill ${getStatusClass(String(value))}`}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    {
      key: 'total_amount',
      header: 'Total Amount',
      render: (value) => `$${Number(value).toFixed(2)}`
    },
    {
      key: 'created_at',
      header: 'Created At',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div style={{ display: 'flex', gap: '8px' }}>
          {row.status !== 'CANCELLED' && row.status !== 'COMPLETED' && (
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => handleCancel(String(value))}
              disabled={cancelling === String(value)}
            >
              {cancelling === String(value) ? 'Cancelling...' : 'Cancel'}
            </button>
          )}
        </div>
      )
    }
  ]

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Orders</h1>
        <p className="page-description">Manage customer orders and track their status</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Order List</h2>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn btn-secondary btn-sm" onClick={() => loadOrders(filters)}>
              ↻ Refresh
            </button>
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
              Create Order
            </button>
          </div>
        </div>
        
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select 
                className="filter-input"
                value={filters.status || ''}
                onChange={(e) => handleFilterChange('status', e.target.value)}
              >
                <option value="">All Statuses</option>
                {ORDER_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Customer Email</label>
              <input
                type="email"
                className="filter-input"
                value={filters.customer_email || ''}
                onChange={(e) => handleFilterChange('customer_email', e.target.value)}
                placeholder="Search by email..."
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Created After</label>
              <input
                type="date"
                className="filter-input"
                value={filters.created_after || ''}
                onChange={(e) => handleFilterChange('created_after', e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Created Before</label>
              <input
                type="date"
                className="filter-input"
                value={filters.created_before || ''}
                onChange={(e) => handleFilterChange('created_before', e.target.value)}
              />
            </div>
          </div>

          <DataTable
            data={orders}
            columns={columns}
            loading={loading}
            emptyMessage="No orders found"
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Create New Order</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Customer Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={form.customer_email}
                    onChange={(e) => setForm(prev => ({ ...prev, customer_email: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Customer Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={form.customer_phone}
                    onChange={(e) => setForm(prev => ({ ...prev, customer_phone: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Shipping Address</label>
                  <div className="address-grid">
                    <div className="form-group">
                      <input
                        type="text"
                        placeholder="Street Address"
                        className="form-input"
                        value={form.shipping_address.street}
                        onChange={(e) => setForm(prev => ({
                          ...prev,
                          shipping_address: { ...prev.shipping_address, street: e.target.value }
                        }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <input
                        type="text"
                        placeholder="City"
                        className="form-input"
                        value={form.shipping_address.city}
                        onChange={(e) => setForm(prev => ({
                          ...prev,
                          shipping_address: { ...prev.shipping_address, city: e.target.value }
                        }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <input
                        type="text"
                        placeholder="State"
                        className="form-input"
                        value={form.shipping_address.state}
                        onChange={(e) => setForm(prev => ({
                          ...prev,
                          shipping_address: { ...prev.shipping_address, state: e.target.value }
                        }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <input
                        type="text"
                        placeholder="Postal Code"
                        className="form-input"
                        value={form.shipping_address.postal_code}
                        onChange={(e) => setForm(prev => ({
                          ...prev,
                          shipping_address: { ...prev.shipping_address, postal_code: e.target.value }
                        }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <input
                        type="text"
                        placeholder="Country"
                        className="form-input"
                        value={form.shipping_address.country}
                        onChange={(e) => setForm(prev => ({
                          ...prev,
                          shipping_address: { ...prev.shipping_address, country: e.target.value }
                        }))}
                        required
                      />
                    </div>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-input"
                    value={form.notes || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
                    rows={3}
                  />
                </div>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? 'Creating...' : 'Create Order'}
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