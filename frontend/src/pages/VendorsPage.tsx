import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { 
  get_vendors, 
  create_vendor, 
  update_vendor, 
  delete_vendor, 
  update_vendor_status 
} from '../api-client'
import { 
  VendorResponse, 
  VendorCreateRequest, 
  VendorUpdateRequest, 
  VendorListParams,
  VENDOR_STATUS_OPTIONS,
  BUSINESS_TYPE_OPTIONS,
  VendorStatus
} from '../types'

export default function VendorsPage() {
  const navigate = useNavigate()
  const [vendors, setVendors] = useState<VendorResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<VendorListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingVendor, setEditingVendor] = useState<VendorResponse | null>(null)
  const [createForm, setCreateForm] = useState<VendorCreateRequest>({
    company_name: '',
    tax_id: '',
    business_type: 'corporation',
    primary_contact_name: '',
    primary_contact_email: '',
    address: '',
    category: ''
  })
  const [editForm, setEditForm] = useState<VendorUpdateRequest | null>(null)
  const [updating, setUpdating] = useState<string | null>(null)

  const loadVendors = async (params: VendorListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_vendors(params)
      setVendors(response.data)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadVendors(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleCreateVendor = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await create_vendor(createForm)
      setToast('Vendor created successfully')
      setShowCreateModal(false)
      setCreateForm({
        company_name: '',
        tax_id: '',
        business_type: 'corporation',
        primary_contact_name: '',
        primary_contact_email: '',
        address: '',
        category: ''
      })
      loadVendors(filters)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditVendor = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingVendor || !editForm) return
    
    try {
      await update_vendor(editingVendor.id, editForm)
      setToast('Vendor updated successfully')
      setShowEditModal(false)
      setEditingVendor(null)
      setEditForm(null)
      loadVendors(filters)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDeleteVendor = async (id: string, companyName: string) => {
    if (!window.confirm(`Delete vendor "${companyName}"?`)) return
    
    try {
      await delete_vendor(id)
      setToast('Vendor deleted successfully')
      loadVendors(filters)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleStatusUpdate = async (id: string, status: VendorStatus) => {
    setUpdating(id)
    try {
      await update_vendor_status(id, status)
      setToast('Status updated successfully')
      loadVendors(filters)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setUpdating(null)
    }
  }

  const openEditModal = (vendor: VendorResponse) => {
    setEditingVendor(vendor)
    setEditForm({
      company_name: vendor.company_name,
      dba_name: vendor.dba_name || '',
      registration_number: vendor.registration_number || '',
      tax_id: vendor.tax_id,
      incorporation_date: vendor.incorporation_date || '',
      business_type: vendor.business_type,
      primary_contact_name: vendor.primary_contact_name,
      primary_contact_email: vendor.primary_contact_email,
      primary_contact_phone: vendor.primary_contact_phone || '',
      billing_contact_name: vendor.billing_contact_name || '',
      billing_contact_email: vendor.billing_contact_email || '',
      address: vendor.address,
      bank_name: vendor.bank_name || '',
      account_number: vendor.account_number || '',
      routing_number: vendor.routing_number || '',
      swift_code: vendor.swift_code || '',
      category: vendor.category,
      commodity_code: vendor.commodity_code || '',
      payment_terms: vendor.payment_terms || '',
      business_references: vendor.business_references || ''
    })
    setShowEditModal(true)
  }

  const columns: Column<VendorResponse>[] = [
    { key: 'vendor_number', header: 'Vendor #' },
    { key: 'company_name', header: 'Company Name' },
    { key: 'category', header: 'Category' },
    { key: 'primary_contact_name', header: 'Primary Contact' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          value={row.status}
          onChange={(e) => handleStatusUpdate(row.id, e.target.value as VendorStatus)}
          disabled={updating === row.id}
          className={`status-pill status-${row.status} form-select`}
        >
          {VENDOR_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>
              {status.replace('_', ' ')}
            </option>
          ))}
        </select>
      )
    },
    {
      key: 'compliance_score',
      header: 'Compliance Score',
      render: (value) => (
        <div>
          <div className="progress-bar">
            <div 
              className="progress-fill" 
              style={{ width: `${value}%` }}
            />
          </div>
          <span>{value}%</span>
        </div>
      )
    },
    { key: 'documents_count', header: 'Documents' },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/vendors/${row.id}`)}>
            Details
          </button>
          <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">
            ✎
          </button>
          <button 
            className="icon-btn" 
            onClick={() => handleDeleteVendor(row.id, row.company_name)}
            title="Delete"
          >
            ✕
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Vendors</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Vendor
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Filters</h3>
          <button className="btn btn-sm btn-secondary" onClick={() => loadVendors(filters)}>
            ↻ Refresh
          </button>
        </div>
        <div className="filters">
          <div className="form-group">
            <label className="form-label">Search</label>
            <input
              type="text"
              className="form-input"
              placeholder="Company name or contact"
              value={filters.search || ''}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={filters.status || ''}
              onChange={(e) => setFilters({ ...filters, status: e.target.value as VendorStatus || undefined })}
            >
              <option value="">All</option>
              {VENDOR_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>
                  {status.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Business Type</label>
            <select
              className="form-select"
              value={filters.business_type || ''}
              onChange={(e) => setFilters({ ...filters, business_type: e.target.value as any || undefined })}
            >
              <option value="">All</option>
              {BUSINESS_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>
                  {type.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Category</label>
            <input
              type="text"
              className="form-input"
              placeholder="Vendor category"
              value={filters.category || ''}
              onChange={(e) => setFilters({ ...filters, category: e.target.value })}
            />
          </div>
        </div>
      </div>

      <div className="card">
        <DataTable
          data={vendors}
          columns={columns}
          loading={loading}
          emptyMessage="No vendors found."
        />
      </div>

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Add New Vendor</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateVendor}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Company Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={createForm.company_name}
                      onChange={(e) => setCreateForm({ ...createForm, company_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Tax ID *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={createForm.tax_id}
                      onChange={(e) => setCreateForm({ ...createForm, tax_id: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Business Type *</label>
                    <select
                      className="form-select"
                      required
                      value={createForm.business_type}
                      onChange={(e) => setCreateForm({ ...createForm, business_type: e.target.value as any })}
                    >
                      {BUSINESS_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>
                          {type.replace('_', ' ')}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Primary Contact Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={createForm.primary_contact_name}
                      onChange={(e) => setCreateForm({ ...createForm, primary_contact_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Primary Contact Email *</label>
                    <input
                      type="email"
                      className="form-input"
                      required
                      value={createForm.primary_contact_email}
                      onChange={(e) => setCreateForm({ ...createForm, primary_contact_email: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Category *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={createForm.category}
                      onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Address *</label>
                  <textarea
                    className="form-textarea"
                    required
                    value={createForm.address}
                    onChange={(e) => setCreateForm({ ...createForm, address: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Vendor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Vendor</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditVendor}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Company Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.company_name || ''}
                      onChange={(e) => setEditForm({ ...editForm, company_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Tax ID</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.tax_id || ''}
                      onChange={(e) => setEditForm({ ...editForm, tax_id: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Business Type</label>
                    <select
                      className="form-select"
                      value={editForm.business_type || ''}
                      onChange={(e) => setEditForm({ ...editForm, business_type: e.target.value as any })}
                    >
                      {BUSINESS_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>
                          {type.replace('_', ' ')}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Primary Contact Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.primary_contact_name || ''}
                      onChange={(e) => setEditForm({ ...editForm, primary_contact_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Primary Contact Email</label>
                    <input
                      type="email"
                      className="form-input"
                      value={editForm.primary_contact_email || ''}
                      onChange={(e) => setEditForm({ ...editForm, primary_contact_email: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.category || ''}
                      onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.address || ''}
                    onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Vendor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">{toast}</div>
      )}
    </div>
  )
}