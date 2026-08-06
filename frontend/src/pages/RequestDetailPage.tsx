import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_purchase_request, update_purchase_request, get_vendors } from '../api-client'
import type { 
  PurchaseRequestResponse, 
  PurchaseRequestUpdate,
  VendorResponse,
  Category,
  JustificationType
} from '../types'
import { 
  CATEGORY_OPTIONS, 
  JUSTIFICATION_TYPE_OPTIONS 
} from '../types'

function RequestDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [request, setRequest] = useState<PurchaseRequestResponse | null>(null)
  const [vendors, setVendors] = useState<VendorResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [showEditModal, setShowEditModal] = useState(false)
  const [form, setForm] = useState<PurchaseRequestUpdate>({})
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (id) {
      loadRequest()
      loadVendors()
    }
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadRequest = async () => {
    if (!id) return
    try {
      setLoading(true)
      const data = await get_purchase_request(id)
      setRequest(data)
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
    if (!request) return
    try {
      const updated = await update_purchase_request(request.id, form)
      setRequest(updated)
      setShowEditModal(false)
      setToast('Purchase request updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const openEditModal = () => {
    if (!request) return
    setForm({
      title: request.title,
      description: request.description,
      category: request.category,
      justification_type: request.justification_type,
      justification_text: request.justification_text || '',
      total_amount: request.total_amount,
      delivery_date: request.delivery_date,
      vendor_id: request.vendor_id
    })
    setShowEditModal(true)
  }

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Purchase Request Details</h1>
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

  if (!request) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Purchase Request Not Found</h1>
        </div>
        <div className="empty-state">
          <div className="empty-state-title">Request not found</div>
          <div className="empty-state-text">The purchase request you're looking for doesn't exist.</div>
          <button onClick={() => navigate('/requests')} className="btn btn-primary">
            Back to Requests
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Purchase Request Details</h1>
        <div className="page-actions">
          <button onClick={() => navigate(-1)} className="btn btn-secondary">
            Back
          </button>
          <button onClick={openEditModal} className="btn btn-primary">
            Edit
          </button>
          {request.status === 'approved' && (
            <button 
              onClick={() => navigate('/orders', { state: { prefilledRequestId: request.id } })} 
              className="btn btn-success"
            >
              Create PO
            </button>
          )}
        </div>
      </div>

      <div className="detail-grid">
        <div className="card detail-card">
          <div className="detail-label">PR Number</div>
          <div className="detail-value">{request.pr_number}</div>
        </div>
        <div className="card detail-card">
          <div className="detail-label">Status</div>
          <div className="detail-value">
            <span className={`status-pill status-${request.status}`}>{request.status}</span>
          </div>
        </div>
        <div className="card detail-card">
          <div className="detail-label">Title</div>
          <div className="detail-value">{request.title}</div>
        </div>
        <div className="card detail-card">
          <div className="detail-label">Category</div>
          <div className="detail-value">{request.category}</div>
        </div>
        <div className="card detail-card">
          <div className="detail-label">Total Amount</div>
          <div className="detail-value">
            <span className="currency">${request.total_amount.toLocaleString()} {request.currency}</span>
          </div>
        </div>
        <div className="card detail-card">
          <div className="detail-label">Delivery Date</div>
          <div className="detail-value">{new Date(request.delivery_date).toLocaleDateString()}</div>
        </div>
        <div className="card detail-card">
          <div className="detail-label">Justification Type</div>
          <div className="detail-value">{request.justification_type}</div>
        </div>
        <div className="card detail-card">
          <div className="detail-label">Created At</div>
          <div className="detail-value">{new Date(request.created_at).toLocaleDateString()}</div>
        </div>
      </div>

      <div className="card" style={{ marginTop: '24px' }}>
        <div style={{ padding: '20px' }}>
          <div className="detail-label">Description</div>
          <div className="detail-value" style={{ marginTop: '8px' }}>{request.description}</div>
        </div>
      </div>

      {request.justification_text && (
        <div className="card" style={{ marginTop: '24px' }}>
          <div style={{ padding: '20px' }}>
            <div className="detail-label">Justification</div>
            <div className="detail-value" style={{ marginTop: '8px' }}>{request.justification_text}</div>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Purchase Request</h2>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title</label>
                  <input
                    type="text"
                    className="input"
                    value={form.title || ''}
                    onChange={(e) => setForm({...form, title: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="textarea"
                    value={form.description || ''}
                    onChange={(e) => setForm({...form, description: e.target.value})}
                    rows={3}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="select"
                    value={form.category || ''}
                    onChange={(e) => setForm({...form, category: e.target.value as Category})}
                  >
                    {CATEGORY_OPTIONS.map(category => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Justification Type</label>
                  <select
                    className="select"
                    value={form.justification_type || ''}
                    onChange={(e) => setForm({...form, justification_type: e.target.value as JustificationType})}
                  >
                    {JUSTIFICATION_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Justification Text</label>
                  <textarea
                    className="textarea"
                    value={form.justification_text || ''}
                    onChange={(e) => setForm({...form, justification_text: e.target.value})}
                    rows={2}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Total Amount</label>
                  <input
                    type="number"
                    step="0.01"
                    className="input"
                    value={form.total_amount || ''}
                    onChange={(e) => setForm({...form, total_amount: Number(e.target.value)})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Delivery Date</label>
                  <input
                    type="date"
                    className="input"
                    value={form.delivery_date || ''}
                    onChange={(e) => setForm({...form, delivery_date: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Vendor</label>
                  <select
                    className="select"
                    value={form.vendor_id || ''}
                    onChange={(e) => setForm({...form, vendor_id: e.target.value || null})}
                  >
                    <option value="">Select vendor</option>
                    {vendors.map(vendor => (
                      <option key={vendor.id} value={vendor.id}>{vendor.name}</option>
                    ))}
                  </select>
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

export default RequestDetailPage