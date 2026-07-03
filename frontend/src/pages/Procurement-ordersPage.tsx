import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_procurement_orders, update_procurement_order, delete_procurement_order, accept_procurement_order, reject_procurement_order, download_receipt } from '../api-client'
import type { ProcurementOrderResponse, ProcurementOrderRequest, ProcurementOrderListParams, RejectOrderRequest } from '../types'
import { ORDER_STATUS_OPTIONS } from '../types'

function ProcurementOrdersPage() {
  const [orders, setOrders] = useState<ProcurementOrderResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [editingOrder, setEditingOrder] = useState<ProcurementOrderResponse | null>(null)
  const [rejectingOrder, setRejectingOrder] = useState<ProcurementOrderResponse | null>(null)
  const [editForm, setEditForm] = useState<ProcurementOrderRequest | null>(null)
  const [rejectForm, setRejectForm] = useState<RejectOrderRequest>({ reason: '' })
  const [filters, setFilters] = useState<ProcurementOrderListParams>({})
  const [toast, setToast] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const loadOrders = async (params: ProcurementOrderListParams = {}) => {
    setLoading(true)
    try {
      const response = await get_procurement_orders(params)
      setOrders(response.results)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadOrders(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof ProcurementOrderListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined
    }))
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingOrder || !editForm) return
    setSubmitting(true)
    try {
      const updatedOrder = await update_procurement_order(editingOrder.id, editForm)
      setOrders(prev => prev.map(o => o.id === updatedOrder.id ? updatedOrder : o))
      setShowEditModal(false)
      setEditingOrder(null)
      setEditForm(null)
      setToast('Procurement order updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!rejectingOrder) return
    setSubmitting(true)
    try {
      const updatedOrder = await reject_procurement_order(rejectingOrder.id, rejectForm)
      setOrders(prev => prev.map(o => o.id === updatedOrder.id ? updatedOrder : o))
      setShowRejectModal(false)
      setRejectingOrder(null)
      setRejectForm({ reason: '' })
      setToast('Procurement order rejected')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this procurement order?')) return
    try {
      await delete_procurement_order(id)
      setOrders(prev => prev.filter(o => o.id !== id))
      setToast('Procurement order deleted successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleAccept = async (id: string) => {
    if (!window.confirm('Are you sure you want to accept this order?')) return
    setActionLoading(id)
    try {
      const updatedOrder = await accept_procurement_order(id)
      setOrders(prev => prev.map(o => o.id === updatedOrder.id ? updatedOrder : o))
      setToast('Order accepted successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const handleDownloadReceipt = async (id: string) => {
    setActionLoading(id)
    try {
      const blob = await download_receipt(id)
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `receipt-${id}.pdf`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      setToast('Receipt downloaded successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const openEditModal = (order: ProcurementOrderResponse) => {
    setEditingOrder(order)
    setEditForm({
      crop_id: order.crop_id,
      quantity_requested: order.quantity_requested,
      offered_price_per_kg: order.offered_price_per_kg,
      delivery_location: order.delivery_location || '',
      delivery_date: order.delivery_date || '',
      notes: order.notes || ''
    })
    setShowEditModal(true)
  }

  const openRejectModal = (order: ProcurementOrderResponse) => {
    setRejectingOrder(order)
    setShowRejectModal(true)
  }

  const columns: Column<ProcurementOrderResponse>[] = [
    { key: 'order_number', header: 'Order #' },
    { key: 'crop_type', header: 'Crop Type' },
    { key: 'farmer_name', header: 'Farmer' },
    {
      key: 'quantity_requested',
      header: 'Quantity (kg)',
      render: (value) => Number(value).toLocaleString('en-IN')
    },
    {
      key: 'offered_price_per_kg',
      header: 'Price/kg',
      render: (value) => `₹${Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
    },
    {
      key: 'total_amount',
      header: 'Total',
      render: (value) => `₹${Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`pill pill-${value}`}>{String(value)}</span>
      )
    },
    {
      key: 'payment_status',
      header: 'Payment',
      render: (value) => (
        <span className={`pill pill-${value}`}>{String(value)}</span>
      )
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString('en-IN')
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          {row.status === 'pending' && (
            <>
              <button
                className="btn btn-sm btn-success"
                onClick={() => handleAccept(row.id)}
                disabled={actionLoading === row.id}
              >
                {actionLoading === row.id ? 'Accepting...' : 'Accept'}
              </button>
              <button
                className="btn btn-sm btn-warning"
                onClick={() => openRejectModal(row)}
              >
                Reject
              </button>
              <button
                className="btn btn-sm btn-primary"
                onClick={() => openEditModal(row)}
              >
                Edit
              </button>
              <button
                className="btn btn-sm btn-danger"
                onClick={() => handleDelete(row.id)}
              >
                Delete
              </button>
            </>
          )}
          {row.status === 'paid' && (
            <button
              className="btn btn-sm btn-secondary"
              onClick={() => handleDownloadReceipt(row.id)}
              disabled={actionLoading === row.id}
            >
              {actionLoading === row.id ? 'Downloading...' : 'Download Receipt'}
            </button>
          )}
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Procurement Orders</h1>
      </div>

      <div className="card">
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                className="input"
                placeholder="Search by order number"
                value={filters.search || ''}
                onChange={(e) => handleFilterChange('search', e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="select"
                value={filters.status || ''}
                onChange={(e) => handleFilterChange('status', e.target.value)}
              >
                <option value="">All</option>
                {ORDER_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <button
                className="btn btn-secondary"
                onClick={() => loadOrders(filters)}
              >
                Refresh
              </button>
            </div>
          </div>

          <DataTable
            data={orders}
            columns={columns}
            loading={loading}
            emptyMessage="No procurement orders found"
          />
        </div>
      </div>

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Procurement Order</h2>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Quantity Requested (kg) *</label>
                  <input
                    type="number"
                    className="form-input"
                    required
                    min="0"
                    step="0.01"
                    value={editForm.quantity_requested}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, quantity_requested: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Offered Price per kg *</label>
                  <input
                    type="number"
                    className="form-input"
                    required
                    min="0"
                    step="0.01"
                    value={editForm.offered_price_per_kg}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, offered_price_per_kg: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Delivery Location</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.delivery_location}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, delivery_location: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Delivery Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.delivery_date}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, delivery_date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.notes}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, notes: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showRejectModal && rejectingOrder && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Reject Order</h2>
            </div>
            <form onSubmit={handleRejectSubmit}>
              <div className="modal-content">
                <p>Rejecting order: <strong>{rejectingOrder.order_number}</strong></p>
                <div className="form-group">
                  <label className="form-label">Rejection Reason *</label>
                  <textarea
                    className="form-textarea"
                    required
                    maxLength={500}
                    value={rejectForm.reason}
                    onChange={(e) => setRejectForm({ reason: e.target.value })}
                    placeholder="Please provide a reason for rejection"
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowRejectModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-danger"
                  disabled={submitting}
                >
                  {submitting ? 'Rejecting...' : 'Reject Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}

export default ProcurementOrdersPage