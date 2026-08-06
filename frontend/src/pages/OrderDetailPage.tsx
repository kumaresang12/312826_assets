import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_purchase_order, update_purchase_order, get_vendors } from '../api-client'
import type { 
  PurchaseOrderResponse, 
  PurchaseOrderUpdate,
  VendorResponse,
  PurchaseOrderStatus
} from '../types'
import { PURCHASE_ORDER_STATUS_OPTIONS } from '../types'

function OrderDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [order, setOrder] = useState<PurchaseOrderResponse | null>(null)
  const [vendors, setVendors] = useState<VendorResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [showEditModal, setShowEditModal] = useState(false)
  const [form, setForm] = useState<PurchaseOrderUpdate>({})
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (id) {
      loadOrder()
      loadVendors()
    }
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadOrder = async () => {
    if (!id) return
    try {
      setLoading(true)
      const data = await get_purchase_order(id)
      setOrder(data)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadVendors = async () => {
    try {
      const data = await get_vendors({ status: 'active' })
      setVendors(data.items)
    } catch (error) {
      console.error('Failed to load vendors:', error)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!order) return
    try {
      const updated = await update_purchase_order(order.id, form)
      setOrder(updated)
      setShowEditModal(false)
      setToast('Purchase order updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const openEditModal = () => {
    if (!order) return
    setForm({
      payment_terms: order.payment_terms,
      shipping_address: order.shipping_address,
      special_instructions: order.special_instructions,
      status: order.status
    })
    setShowEditModal(true)
  }

  const getVendorName = (vendorId: string) => {
    const vendor = vendors.find(v => v.id === vendorId)
    return vendor ? vendor.name : vendorId
  }

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Purchase Order Details</h1>
        </div>
        <div className="detail-grid">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="card detail-card">
              <div className="loading-skeleton" style={{ height: '12px', width: '80px', marginBottom: '4px' }}></div>
              <div className="loading-skeleton" style={{ height: '16px', width: '120px' }}></div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Purchase Order Not Found</h1>
        </div>
        <div className="empty-state">
          <div className="empty-state-title">Order not found</div>
          <div className="empty-state-text">The purchase order you're looking for doesn't exist.</div>
          <button onClick={() => navigate('/orders')} className="btn btn-primary">
            Back to Orders
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Purchase Order Details</h1>
        <div className="page-actions">
          <button onClick={() => navigate(-1)} className="btn btn-secondary">
            Back
          </button>
          <button onClick={openEditModal} className="btn btn-primary">
            Edit
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="card detail-card">
          <div className="detail-label">PO Number</div>
          <div className="detail-value">{order.po_number}</div>
        </div>
        <div className="card detail-card">
          <div className="detail-label">Status</div>
          <div className="detail-value">
            <span className={`status-pill status-${order.status}`}>{order.status}</span>
          </div>
        </div>
        <div className="card detail-card">
          <div className="detail-label">Vendor</div>
          <div className="detail-value">{getVendorName(order.vendor_id)}</div>
        </div>
        <div className="card detail-card">
          <div className="detail-label">Total Amount</div>
          <div className="detail-value">
            <span className="currency">${order.total_amount.toLocaleString()} {order.currency}</span>
          </div>
        </div>
        <div className="card detail-card">
          <div className="detail-label">Payment Terms</div>
          <div className="detail-value">{order.payment_terms}</div>
        </div>
        <div className="card detail-card">
          <div className="detail-label">Sent Date</div>
          <div className="detail-value">
            {order.sent_date ? new Date(order.sent_date).toLocaleDateString() : '-'}
          </div>
        </div>
        <div className="card detail-card">
          <div className="detail-label">Acknowledgment Date</div>
          <div className="detail-value">
            {order.acknowledgment_date ? new Date(order.acknowledgment_date).toLocaleDateString() : '-'}
          </div>
        </div>
        <div className="card detail-card">
          <div className="detail-label">Delivery Date</div>
          <div className="detail-value">
            {order.delivery_date ? new Date(order.delivery_date).toLocaleDateString() : '-'}
          </div>
        </div>
      </div>

      {order.shipping_address && (
        <div className="card" style={{ marginTop: '24px' }}>
          <div style={{ padding: '20px' }}>
            <div className="detail-label">Shipping Address</div>
            <div className="detail-value" style={{ marginTop: '8px' }}>{order.shipping_address}</div>
          </div>
        </div>
      )}

      {order.special_instructions && (
        <div className="card" style={{ marginTop: '24px' }}>
          <div style={{ padding: '20px' }}>
            <div className="detail-label">Special Instructions</div>
            <div className="detail-value" style={{ marginTop: '8px' }}>{order.special_instructions}</div>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Purchase Order</h2>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="select"
                    value={form.status || ''}
                    onChange={(e) => setForm({...form, status: e.target.value as PurchaseOrderStatus})}
                  >
                    {PURCHASE_ORDER_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Terms</label>
                  <input
                    type="text"
                    className="input"
                    value={form.payment_terms || ''}
                    onChange={(e) => setForm({...form, payment_terms: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Shipping Address</label>
                  <textarea
                    className="textarea"
                    value={form.shipping_address || ''}
                    onChange={(e) => setForm({...form, shipping_address: e.target.value})}
                    rows={3}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Special Instructions</label>
                  <textarea
                    className="textarea"
                    value={form.special_instructions || ''}
                    onChange={(e) => setForm({...form, special_instructions: e.target.value})}
                    rows={3}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowEditModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}

export default OrderDetailPage