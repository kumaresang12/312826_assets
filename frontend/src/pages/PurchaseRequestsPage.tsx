import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_purchase_requests, create_purchase_request, update_purchase_request, delete_purchase_request, submit_purchase_request, get_vendors } from '../api-client'
import type { 
  PurchaseRequestResponse, 
  PurchaseRequestListParams, 
  PurchaseRequestCreate,
  PurchaseRequestUpdate,
  VendorResponse,
  PurchaseRequestStatus,
  Category,
  JustificationType
} from '../types'
import { 
  PURCHASE_REQUEST_STATUS_OPTIONS, 
  CATEGORY_OPTIONS, 
  JUSTIFICATION_TYPE_OPTIONS 
} from '../types'

function PurchaseRequestsPage() {
  const navigate = useNavigate()
  const [requests, setRequests] = useState<PurchaseRequestResponse[]>([])
  const [vendors, setVendors] = useState<VendorResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<PurchaseRequestListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingRequest, setEditingRequest] = useState<PurchaseRequestResponse | null>(null)
  const [form, setForm] = useState<PurchaseRequestCreate>({
    requester_id: 'user-123',
    title: '',
    description: '',
    category: 'IT Equipment',
    justification_type: 'New Capability',
    justification_text: '',
    total_amount: 0,
    currency: 'USD',
    delivery_date: '',
    vendor_id: null
  })
  const [submitting, setSubmitting] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    loadData()
    loadVendors()
  }, [])

  useEffect(() => {
    loadData()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadData = async () => {
    try {
      setLoading(true)
      const data = await get_purchase_requests(filters)
      setRequests(data.items)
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

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newRequest = await create_purchase_request(form)
      setRequests([newRequest, ...requests])
      setShowModal(false)
      setForm({
        requester_id: 'user-123',
        title: '',
        description: '',
        category: 'IT Equipment',
        justification_type: 'New Capability',
        justification_text: '',
        total_amount: 0,
        currency: 'USD',
        delivery_date: '',
        vendor_id: null
      })
      setToast('Purchase request created successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingRequest) return
    try {
      const updateData: PurchaseRequestUpdate = {
        title: form.title,
        description: form.description,
        category: form.category,
        justification_type: form.justification_type,
        justification_text: form.justification_text,
        total_amount: form.total_amount,
        delivery_date: form.delivery_date,
        vendor_id: form.vendor_id
      }
      const updated = await update_purchase_request(editingRequest.id, updateData)
      setRequests(requests.map(r => r.id === updated.id ? updated : r))
      setShowModal(false)
      setEditingRequest(null)
      setToast('Purchase request updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this purchase request?')) return
    try {
      await delete_purchase_request(id)
      setRequests(requests.filter(r => r.id !== id))
      setToast('Purchase request deleted successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleSubmit = async (id: string) => {
    try {
      setSubmitting(id)
      const updated = await submit_purchase_request(id)
      setRequests(requests.map(r => r.id === updated.id ? updated : r))
      setToast('Purchase request submitted for approval')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(null)
    }
  }

  const openCreateModal = () => {
    setEditingRequest(null)
    setForm({
      requester_id: 'user-123',
      title: '',
      description: '',
      category: 'IT Equipment',
      justification_type: 'New Capability',
      justification_text: '',
      total_amount: 0,
      currency: 'USD',
      delivery_date: '',
      vendor_id: null
    })
    setShowModal(true)
  }

  const openEditModal = (request: PurchaseRequestResponse) => {
    setEditingRequest(request)
    setForm({
      requester_id: request.requester_id,
      title: request.title,
      description: request.description,
      category: request.category,
      justification_type: request.justification_type,
      justification_text: request.justification_text || '',
      total_amount: request.total_amount,
      currency: request.currency,
      delivery_date: request.delivery_date,
      vendor_id: request.vendor_id
    })
    setShowModal(true)
  }

  const columns: Column<PurchaseRequestResponse>[] = [
    { key: 'pr_number', header: 'PR Number' },
    { key: 'title', header: 'Title' },
    { 
      key: 'category', 
      header: 'Category',
      render: (value) => <span className="status-pill">{String(value)}</span>
    },
    { 
      key: 'total_amount', 
      header: 'Amount',
      render: (value, row) => <span className="currency">${Number(value).toLocaleString()} {row.currency}</span>
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => <span className={`status-pill status-${String(value)}`}>{String(value)}</span>
    },
    { 
      key: 'delivery_date', 
      header: 'Delivery Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button onClick={() => navigate(`/requests/${row.id}`)} className="btn btn-sm btn-secondary">
            View Details
          </button>
          <button onClick={() => openEditModal(row)} className="btn btn-sm btn-secondary">
            Edit
          </button>
          {row.status === 'draft' && (
            <button 
              onClick={() => handleSubmit(row.id)} 
              disabled={submitting === row.id}
              className="btn btn-sm btn-primary"
            >
              {submitting === row.id ? 'Submitting...' : 'Submit'}
            </button>
          )}
          <button onClick={() => handleDelete(row.id)} className="btn btn-sm btn-error">
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Purchase Requests</h1>
        <div className="page-actions">
          <button onClick={loadData} className="btn btn-secondary">
            Refresh
          </button>
          <button onClick={openCreateModal} className="btn btn-primary">
            + New Request
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select 
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({...filters, status: e.target.value as PurchaseRequestStatus || undefined})}
          >
            <option value="">All</option>
            {PURCHASE_REQUEST_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Category</label>
          <select 
            className="select"
            value={filters.category || ''}
            onChange={(e) => setFilters({...filters, category: e.target.value as Category || undefined})}
          >
            <option value="">All</option>
            {CATEGORY_OPTIONS.map(category => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Min Amount</label>
          <input 
            type="number"
            className="input"
            value={filters.min_amount || ''}
            onChange={(e) => setFilters({...filters, min_amount: e.target.value ? Number(e.target.value) : undefined})}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Max Amount</label>
          <input 
            type="number"
            className="input"
            value={filters.max_amount || ''}
            onChange={(e) => setFilters({...filters, max_amount: e.target.value ? Number(e.target.value) : undefined})}
          />
        </div>
      </div>

      <DataTable data={requests} columns={columns} loading={loading} />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingRequest ? 'Edit Purchase Request' : 'Create Purchase Request'}
              </h2>
            </div>
            <form onSubmit={editingRequest ? handleEdit : handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Title</label>
                  <input
                    type="text"
                    className="input"
                    value={form.title}
                    onChange={(e) => setForm({...form, title: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Description</label>
                  <textarea
                    className="textarea"
                    value={form.description}
                    onChange={(e) => setForm({...form, description: e.target.value})}
                    required
                    rows={3}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Category</label>
                  <select
                    className="select"
                    value={form.category}
                    onChange={(e) => setForm({...form, category: e.target.value as Category})}
                    required
                  >
                    {CATEGORY_OPTIONS.map(category => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Justification Type</label>
                  <select
                    className="select"
                    value={form.justification_type}
                    onChange={(e) => setForm({...form, justification_type: e.target.value as JustificationType})}
                    required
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
                    value={form.justification_text}
                    onChange={(e) => setForm({...form, justification_text: e.target.value})}
                    rows={2}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Total Amount</label>
                  <input
                    type="number"
                    step="0.01"
                    className="input"
                    value={form.total_amount}
                    onChange={(e) => setForm({...form, total_amount: Number(e.target.value)})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Delivery Date</label>
                  <input
                    type="date"
                    className="input"
                    value={form.delivery_date}
                    onChange={(e) => setForm({...form, delivery_date: e.target.value})}
                    required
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
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingRequest ? 'Update' : 'Create'}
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

export default PurchaseRequestsPage