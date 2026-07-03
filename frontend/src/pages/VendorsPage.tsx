import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_vendors, create_vendor, update_vendor } from '../api-client'
import type { VendorResponse, VendorCreate, VendorUpdate, VendorListParams } from '../types'

function VendorsPage() {
  const [vendors, setVendors] = useState<VendorResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingVendor, setEditingVendor] = useState<VendorResponse | null>(null)
  const [filtersOpen, setFiltersOpen] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)
  
  const [filters, setFilters] = useState<VendorListParams>({
    page: 1,
    page_size: 20,
    sort_by: 'name',
    order: 'asc'
  })
  
  const [createForm, setCreateForm] = useState<VendorCreate>({
    name: '',
    segment: 'premium_fine_dining',
    contact_person: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    cuisine_types: '',
    capacity: 50,
    commission_rate: 15,
    specialties: '',
    certifications: ''
  })
  
  const [editForm, setEditForm] = useState<VendorUpdate>({})

  const loadVendors = async () => {
    try {
      setLoading(true)
      const response = await get_vendors(filters)
      setVendors(response.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadVendors()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await create_vendor(createForm)
      setShowCreateModal(false)
      setCreateForm({
        name: '',
        segment: 'premium_fine_dining',
        contact_person: '',
        phone: '',
        email: '',
        address: '',
        city: '',
        cuisine_types: '',
        capacity: 50,
        commission_rate: 15,
        specialties: '',
        certifications: ''
      })
      setToast('Vendor created successfully')
      loadVendors()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingVendor) return
    
    try {
      await update_vendor(editingVendor.id, editForm)
      setShowEditModal(false)
      setEditingVendor(null)
      setEditForm({})
      setToast('Vendor updated successfully')
      loadVendors()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleStatusUpdate = async (id: string, status: string) => {
    setUpdating(id)
    try {
      await update_vendor(id, { status: status as any })
      setToast('Status updated successfully')
      loadVendors()
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setUpdating(null)
    }
  }

  const openEditModal = (vendor: VendorResponse) => {
    setEditingVendor(vendor)
    setEditForm({
      name: vendor.name,
      contact_person: vendor.contact_person,
      phone: vendor.phone,
      email: vendor.email,
      address: vendor.address,
      city: vendor.city,
      cuisine_types: vendor.cuisine_types || '',
      capacity: vendor.capacity,
      commission_rate: vendor.commission_rate,
      specialties: vendor.specialties || '',
      certifications: vendor.certifications || '',
      status: vendor.status,
      rating: vendor.rating
    })
    setShowEditModal(true)
  }

  const renderRating = (rating?: number) => {
    if (!rating) return '-'
    const stars = []
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <span key={i} className={`star ${i <= rating ? 'filled' : ''}`}>
          ★
        </span>
      )
    }
    return <div className="rating-stars">{stars}</div>
  }

  const columns: Column<VendorResponse>[] = [
    { 
      key: 'name', 
      header: 'Name',
      render: (value) => <span className="link">{value}</span>
    },
    {
      key: 'segment',
      header: 'Segment',
      render: (value) => (
        <span className={`segment-pill segment-${value}`}>
          {String(value).replace('_', ' ').toUpperCase()}
        </span>
      )
    },
    { key: 'city', header: 'City' },
    { key: 'cuisine_types', header: 'Cuisine Types' },
    { 
      key: 'rating', 
      header: 'Rating',
      render: (value) => renderRating(Number(value))
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <div className="dropdown">
          <div className={`status-pill status-${value}`}>
            {updating === row.id ? 'Updating...' : String(value).toUpperCase()}
          </div>
          <div className="dropdown-content">
            {['active', 'inactive', 'pending'].map(status => (
              <button
                key={status}
                className="dropdown-item"
                onClick={() => handleStatusUpdate(row.id, status)}
                disabled={updating === row.id}
              >
                {status.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      )
    },
    { key: 'total_orders', header: 'Orders' },
    { 
      key: 'commission_rate', 
      header: 'Commission',
      render: (value) => `${value}%`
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

  if (loading && vendors.length === 0) {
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
                {['active', 'inactive', 'pending'].map(status => (
                  <option key={status} value={status}>{status.toUpperCase()}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Segment</label>
              <select 
                className="form-select"
                value={filters.segment || ''}
                onChange={(e) => setFilters({ ...filters, segment: e.target.value as any, page: 1 })}
              >
                <option value="">All</option>
                {['premium_fine_dining', 'event_caterers', 'niche_specialists', 'emerging_premium'].map(segment => (
                  <option key={segment} value={segment}>{segment.replace('_', ' ').toUpperCase()}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">City</label>
              <input 
                type="text"
                className="form-input"
                value={filters.city || ''}
                onChange={(e) => setFilters({ ...filters, city: e.target.value, page: 1 })}
                placeholder="Filter by city..."
              />
            </div>
            <div className="form-group">
              <label className="form-label">Search</label>
              <input 
                type="text"
                className="form-input"
                value={filters.search || ''}
                onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
                placeholder="Search vendors..."
              />
            </div>
          </div>
        )}
      </div>

      <div className="actions-bar">
        <div className="actions-left">
          <h2>Vendors</h2>
        </div>
        <div className="actions-right">
          <button className="btn btn-secondary" onClick={loadVendors}>
            🔄 Refresh
          </button>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Add Vendor
          </button>
        </div>
      </div>

      {error && (
        <div className="card" style={{ background: 'var(--color-red)', color: 'white', marginBottom: '1rem' }}>
          <div className="card-content">Error: {error}</div>
        </div>
      )}

      <DataTable data={vendors} columns={columns} />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Add New Vendor</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-content">
                <div className="form-grid">
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Name *</label>
                      <input 
                        type="text"
                        className="form-input"
                        value={createForm.name}
                        onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Segment *</label>
                      <select 
                        className="form-select"
                        value={createForm.segment}
                        onChange={(e) => setCreateForm({ ...createForm, segment: e.target.value as any })}
                        required
                      >
                        {['premium_fine_dining', 'event_caterers', 'niche_specialists', 'emerging_premium'].map(segment => (
                          <option key={segment} value={segment}>{segment.replace('_', ' ').toUpperCase()}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Contact Person *</label>
                      <input 
                        type="text"
                        className="form-input"
                        value={createForm.contact_person}
                        onChange={(e) => setCreateForm({ ...createForm, contact_person: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone *</label>
                      <input 
                        type="tel"
                        className="form-input"
                        value={createForm.phone}
                        onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email *</label>
                    <input 
                      type="email"
                      className="form-input"
                      value={createForm.email}
                      onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Address *</label>
                    <textarea 
                      className="form-textarea"
                      value={createForm.address}
                      onChange={(e) => setCreateForm({ ...createForm, address: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">City *</label>
                      <input 
                        type="text"
                        className="form-input"
                        value={createForm.city}
                        onChange={(e) => setCreateForm({ ...createForm, city: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Capacity</label>
                      <input 
                        type="number"
                        className="form-input"
                        min="1"
                        value={createForm.capacity}
                        onChange={(e) => setCreateForm({ ...createForm, capacity: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Cuisine Types</label>
                    <input 
                      type="text"
                      className="form-input"
                      value={createForm.cuisine_types}
                      onChange={(e) => setCreateForm({ ...createForm, cuisine_types: e.target.value })}
                      placeholder="e.g., Italian, French, Asian"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Commission Rate (%) *</label>
                    <input 
                      type="number"
                      className="form-input"
                      min="0"
                      max="100"
                      step="0.1"
                      value={createForm.commission_rate}
                      onChange={(e) => setCreateForm({ ...createForm, commission_rate: Number(e.target.value) })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Specialties</label>
                    <textarea 
                      className="form-textarea"
                      value={createForm.specialties}
                      onChange={(e) => setCreateForm({ ...createForm, specialties: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Certifications</label>
                    <textarea 
                      className="form-textarea"
                      value={createForm.certifications}
                      onChange={(e) => setCreateForm({ ...createForm, certifications: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Add Vendor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingVendor && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Vendor</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-content">
                <div className="form-grid">
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Name</label>
                      <input 
                        type="text"
                        className="form-input"
                        value={editForm.name || ''}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Contact Person</label>
                      <input 
                        type="text"
                        className="form-input"
                        value={editForm.contact_person || ''}
                        onChange={(e) => setEditForm({ ...editForm, contact_person: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Phone</label>
                      <input 
                        type="tel"
                        className="form-input"
                        value={editForm.phone || ''}
                        onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Email</label>
                      <input 
                        type="email"
                        className="form-input"
                        value={editForm.email || ''}
                        onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">City</label>
                      <input 
                        type="text"
                        className="form-input"
                        value={editForm.city || ''}
                        onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Status</label>
                      <select 
                        className="form-select"
                        value={editForm.status || ''}
                        onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                      >
                        {['active', 'inactive', 'pending'].map(status => (
                          <option key={status} value={status}>{status.toUpperCase()}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Commission Rate (%)</label>
                      <input 
                        type="number"
                        className="form-input"
                        min="0"
                        max="100"
                        step="0.1"
                        value={editForm.commission_rate || ''}
                        onChange={(e) => setEditForm({ ...editForm, commission_rate: Number(e.target.value) })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Rating</label>
                      <input 
                        type="number"
                        className="form-input"
                        min="0"
                        max="5"
                        step="0.1"
                        value={editForm.rating || ''}
                        onChange={(e) => setEditForm({ ...editForm, rating: Number(e.target.value) })}
                      />
                    </div>
                  </div>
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
        <div className={`toast ${toast.includes('Error') || toast.includes('Failed') ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </>
  )
}

export default VendorsPage