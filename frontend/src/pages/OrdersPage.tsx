import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_orders, create_order, update_order, update_order_status, get_vendors } from '../api-client'
import type { OrderResponse, OrderCreate, OrderUpdate, OrderListParams, VendorResponse } from '../types'

function OrdersPage() {
  const [orders, setOrders] = useState<OrderResponse[]>([])
  const [vendors, setVendors] = useState<VendorResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingOrder, setEditingOrder] = useState<OrderResponse | null>(null)
  const [filtersOpen, setFiltersOpen] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)
  
  const [filters, setFilters] = useState<OrderListParams>({
    page: 1,
    page_size: 20,
    sort_by: 'created_at',
    order: 'desc'
  })
  
  const [createForm, setCreateForm] = useState<OrderCreate>({
    vendor_id: '',
    customer_name: '',
    customer_phone: '',
    customer_email: '',
    delivery_address: '',
    delivery_date: '',
    event_type: 'corporate',
    guest_count: 1,
    items: '',
    special_instructions: '',
    total_amount: 0,
    commission_rate: 15
  })
  
  const [editForm, setEditForm] = useState<OrderUpdate>({})

  const loadOrders = async () => {
    try {
      setLoading(true)
      const response = await get_orders(filters)
      setOrders(response.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadVendors = async () => {
    try {
      const response = await get_vendors({ status: 'active' })
      setVendors(response.items)
    } catch (err) {
      console.error('Failed to load vendors:', err)
    }
  }

  useEffect(() => {
    loadOrders()
  }, [filters])

  useEffect(() => {
    loadVendors()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await create_order(createForm)
      setShowCreateModal(false)
      setCreateForm({
        vendor_id: '',
        customer_name: '',
        customer_phone: '',
        customer_email: '',
        delivery_address: '',
        delivery_date: '',
        event_type: 'corporate',
        guest_count: 1,
        items: '',
        special_instructions: '',
        total_amount: 0,
        commission_rate: 15
      })
      setToast('Order created successfully')
      loadOrders()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingOrder) return
    
    try {
      await update_order(editingOrder.id, editForm)
      setShowEditModal(false)
      setEditingOrder(null)
      setEditForm({})
      setToast('Order updated successfully')
      loadOrders()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleStatusUpdate = async (id: string, status: string) => {
    setUpdating(id)
    try {
      await update_order_status(id, status)
      setToast('Status updated successfully')
      loadOrders()
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setUpdating(null)
    }
  }

  const openEditModal = (order: OrderResponse) => {
    setEditingOrder(order)
    setEditForm({
      customer_name: order.customer_name,
      customer_phone: order.customer_phone,
      customer_email: order.customer_email || '',
      delivery_address: order.delivery_address,
      delivery_date: order.delivery_date,
      event_type: order.event_type,
      guest_count: order.guest_count,
      items: order.items,
      special_instructions: order.special_instructions || '',
      total_amount: order.total_amount,
      status: order.status
    })
    setShowEditModal(true)
  }

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount)
  }

  const columns: Column<OrderResponse>[] = [
    { 
      key: 'order_number', 
      header: 'Order #',
      render: (value) => <span className="link">{value}</span>
    },
    { key: 'customer_name', header: 'Customer' },
    { key: 'vendor_name', header: 'Vendor' },
    { 
      key: 'event_type', 
      header: 'Event Type',
      render: (value) => value ? String(value).replace('_', ' ').toUpperCase() : '-'
    },
    { 
      key: 'delivery_date', 
      header: 'Delivery Date',
      render: (value) => formatDateTime(String(value))
    },
    { key: 'guest_count', header: 'Guests' },
    { 
      key: 'total_amount', 
      header: 'Amount',
      render: (value) => formatCurrency(Number(value))
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <div className="dropdown">
          <div className={`status-pill status-${value}`}>
            {updating === row.id ? 'Updating...' : String(value).replace('_', ' ').toUpperCase()}
          </div>
          <div className="dropdown-content">
            {['pending', 'confirmed', 'preparing', 'ready', 'in_transit', 'delivered', 'cancelled'].map(status => (
              <button
                key={status}
                className="dropdown-item"
                onClick={() => handleStatusUpdate(row.id, status)}
                disabled={updating === row.id}
              >
                {status.replace('_', ' ').toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button className="icon-btn" onClick={() => openEditModal(row)}>
          ✏️
        </button>
      )
    }
  ]

  if (loading && orders.length === 0) {
    return (
      <div className="loading-spinner">
        <div className="spinner"></div>
      </div>
    )
  }

  return (
    <>
      <div className="filters-section card">
        <div className="filters-header" onClick={() => setFiltersOpen(!filtersOpen)}>
          <h3>Filters</h3>
          <span>{filtersOpen ? '−' : '+'}</span>
        </div>
        {filtersOpen && (
          <div className="filters-content">
            <div className="form-group">
              <label className="form-label">Status</label>
              <select 
                className="form-select"
                value={filters.status || ''}
                onChange={(e) => setFilters({ ...filters, status: e.target.value as any, page: 1 })}
              >
                <option value="">All</option>
                {['pending', 'confirmed', 'preparing', 'ready', 'in_transit', 'delivered', 'cancelled'].map(status => (
                  <option key={status} value={status}>{status.replace('_', ' ').toUpperCase()}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Vendor</label>
              <select 
                className="form-select"
                value={filters.vendor_id || ''}
                onChange={(e) => setFilters({ ...filters, vendor_id: e.target.value, page: 1 })}
              >
                <option value="">All Vendors</option>
                {vendors.map(vendor => (
                  <option key={vendor.id} value={vendor.id}>{vendor.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Customer Name</label>
              <input 
                type="text"
                className="form-input"
                value={filters.customer_name || ''}
                onChange={(e) => setFilters({ ...filters, customer_name: e.target.value, page: 1 })}
                placeholder="Search by customer name..."
              />
            </div>
            <div className="form-group">
              <label className="form-label">Date From</label>
              <input 
                type="date"
                className="form-input"
                value={filters.date_from || ''}
                onChange={(e) => setFilters({ ...filters, date_from: e.target.value, page: 1 })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Date To</label>
              <input 
                type="date"
                className="form-input"
                value={filters.date_to || ''}
                onChange={(e) => setFilters({ ...filters, date_to: e.target.value, page: 1 })}
              />
            </div>
          </div>
        )}
      </div>

      <div className="actions-bar">
        <div className="actions-left">
          <h2>Orders</h2>
        </div>
        <div className="actions-right">
          <button className="btn btn-secondary" onClick={loadOrders}>
            🔄 Refresh
          </button>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + New Order
          </button>
        </div>
      </div>

      {error && (
        <div className="card" style={{ background: 'var(--color-red)', color: 'white', marginBottom: '1rem' }}>
          <div className="card-content">Error: {error}</div>
        </div>
      )}

      <DataTable data={orders} columns={columns} />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Create New Order</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-content">
                <div className="form-grid">
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Vendor *</label>
                      <select 
                        className="form-select"
                        value={createForm.vendor_id}
                        onChange={(e) => setCreateForm({ ...createForm, vendor_id: e.target.value })}
                        required
                      >
                        <option value="">Select Vendor</option>
                        {vendors.map(vendor => (
                          <option key={vendor.id} value={vendor.id}>{vendor.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Event Type</label>
                      <select 
                        className="form-select"
                        value={createForm.event_type}
                        onChange={(e) => setCreateForm({ ...createForm, event_type: e.target.value as any })}
                      >
                        {['corporate', 'wedding', 'birthday', 'conference', 'other'].map(type => (
                          <option key={type} value={type}>{type.toUpperCase()}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Customer Name *</label>
                      <input 
                        type="text"
                        className="form-input"
                        value={createForm.customer_name}
                        onChange={(e) => setCreateForm({ ...createForm, customer_name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone *</label>
                      <input 
                        type="tel"
                        className="form-input"
                        value={createForm.customer_phone}
                        onChange={(e) => setCreateForm({ ...createForm, customer_phone: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input 
                      type="email"
                      className="form-input"
                      value={createForm.customer_email}
                      onChange={(e) => setCreateForm({ ...createForm, customer_email: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Delivery Address *</label>
                    <textarea 
                      className="form-textarea"
                      value={createForm.delivery_address}
                      onChange={(e) => setCreateForm({ ...createForm, delivery_address: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Delivery Date *</label>
                      <input 
                        type="datetime-local"
                        className="form-input"
                        value={createForm.delivery_date}
                        onChange={(e) => setCreateForm({ ...createForm, delivery_date: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Guest Count</label>
                      <input 
                        type="number"
                        className="form-input"
                        min="1"
                        value={createForm.guest_count}
                        onChange={(e) => setCreateForm({ ...createForm, guest_count: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Items *</label>
                    <textarea 
                      className="form-textarea"
                      value={createForm.items}
                      onChange={(e) => setCreateForm({ ...createForm, items: e.target.value })}
                      placeholder="Describe the food items and quantities..."
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Special Instructions</label>
                    <textarea 
                      className="form-textarea"
                      value={createForm.special_instructions}
                      onChange={(e) => setCreateForm({ ...createForm, special_instructions: e.target.value })}
                    />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Total Amount *</label>
                      <input 
                        type="number"
                        className="form-input"
                        min="0"
                        step="0.01"
                        value={createForm.total_amount}
                        onChange={(e) => setCreateForm({ ...createForm, total_amount: Number(e.target.value) })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Commission Rate (%)</label>
                      <input 
                        type="number"
                        className="form-input"
                        min="0"
                        max="100"
                        step="0.1"
                        value={createForm.commission_rate}
                        onChange={(e) => setCreateForm({ ...createForm, commission_rate: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingOrder && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Order</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-content">
                <div className="form-grid">
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Customer Name</label>
                      <input 
                        type="text"
                        className="form-input"
                        value={editForm.customer_name || ''}
                        onChange={(e) => setEditForm({ ...editForm, customer_name: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone</label>
                      <input 
                        type="tel"
                        className="form-input"
                        value={editForm.customer_phone || ''}
                        onChange={(e) => setEditForm({ ...editForm, customer_phone: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input 
                      type="email"
                      className="form-input"
                      value={editForm.customer_email || ''}
                      onChange={(e) => setEditForm({ ...editForm, customer_email: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Total Amount</label>
                    <input 
                      type="number"
                      className="form-input"
                      min="0"
                      step="0.01"
                      value={editForm.total_amount || ''}
                      onChange={(e) => setEditForm({ ...editForm, total_amount: Number(e.target.value) })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select 
                      className="form-select"
                      value={editForm.status || ''}
                      onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                    >
                      {['pending', 'confirmed', 'preparing', 'ready', 'in_transit', 'delivered', 'cancelled'].map(status => (
                        <option key={status} value={status}>{status.replace('_', ' ').toUpperCase()}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('Failed') ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </>
  )
}

export default OrdersPage