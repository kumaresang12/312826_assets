import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_crops, create_crop, update_crop, delete_crop, get_farmers, create_procurement_order } from '../api-client'
import type { CropResponse, CropRequest, CropListParams, FarmerResponse, ProcurementOrderRequest } from '../types'
import { CROP_TYPE_OPTIONS, QUALITY_GRADE_OPTIONS, CERTIFICATION_STATUS_OPTIONS } from '../types'

function CropsPage() {
  const [crops, setCrops] = useState<CropResponse[]>([])
  const [farmers, setFarmers] = useState<FarmerResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showOrderModal, setShowOrderModal] = useState(false)
  const [editingCrop, setEditingCrop] = useState<CropResponse | null>(null)
  const [orderingCrop, setOrderingCrop] = useState<CropResponse | null>(null)
  const [createForm, setCreateForm] = useState<CropRequest>({
    farmer_id: '',
    crop_type: 'rice',
    variety: '',
    quantity_kg: 0,
    price_per_kg: 0,
    harvest_date: '',
    quality_grade: 'A',
    description: '',
    certification_documents: []
  })
  const [editForm, setEditForm] = useState<CropRequest | null>(null)
  const [orderForm, setOrderForm] = useState<ProcurementOrderRequest>({
    crop_id: '',
    quantity_requested: 0,
    offered_price_per_kg: 0,
    delivery_location: '',
    delivery_date: '',
    notes: ''
  })
  const [filters, setFilters] = useState<CropListParams>({})
  const [toast, setToast] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const loadCrops = async (params: CropListParams = {}) => {
    setLoading(true)
    try {
      const response = await get_crops(params)
      setCrops(response.results)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadFarmers = async () => {
    try {
      const response = await get_farmers({ verification_status: 'verified' })
      setFarmers(response.results)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  useEffect(() => {
    loadCrops(filters)
    loadFarmers()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof CropListParams, value: string | number) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined
    }))
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const newCrop = await create_crop(createForm)
      setCrops(prev => [newCrop, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        farmer_id: '',
        crop_type: 'rice',
        variety: '',
        quantity_kg: 0,
        price_per_kg: 0,
        harvest_date: '',
        quality_grade: 'A',
        description: '',
        certification_documents: []
      })
      setToast('Crop listing created successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingCrop || !editForm) return
    setSubmitting(true)
    try {
      const updatedCrop = await update_crop(editingCrop.id, editForm)
      setCrops(prev => prev.map(c => c.id === updatedCrop.id ? updatedCrop : c))
      setShowEditModal(false)
      setEditingCrop(null)
      setEditForm(null)
      setToast('Crop listing updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await create_procurement_order(orderForm)
      setShowOrderModal(false)
      setOrderingCrop(null)
      setOrderForm({
        crop_id: '',
        quantity_requested: 0,
        offered_price_per_kg: 0,
        delivery_location: '',
        delivery_date: '',
        notes: ''
      })
      setToast('Procurement order created successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this crop listing?')) return
    try {
      await delete_crop(id)
      setCrops(prev => prev.filter(c => c.id !== id))
      setToast('Crop listing deleted successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const openEditModal = (crop: CropResponse) => {
    setEditingCrop(crop)
    setEditForm({
      farmer_id: crop.farmer_id,
      crop_type: crop.crop_type,
      variety: crop.variety,
      quantity_kg: crop.quantity_kg,
      price_per_kg: crop.price_per_kg,
      harvest_date: crop.harvest_date,
      quality_grade: crop.quality_grade,
      description: crop.description || '',
      certification_documents: crop.certification_documents
    })
    setShowEditModal(true)
  }

  const openOrderModal = (crop: CropResponse) => {
    setOrderingCrop(crop)
    setOrderForm({
      crop_id: crop.id,
      quantity_requested: crop.quantity_kg,
      offered_price_per_kg: crop.price_per_kg,
      delivery_location: '',
      delivery_date: '',
      notes: ''
    })
    setShowOrderModal(true)
  }

  const columns: Column<CropResponse>[] = [
    { key: 'crop_type', header: 'Crop Type' },
    { key: 'variety', header: 'Variety' },
    { key: 'farmer_name', header: 'Farmer' },
    {
      key: 'quantity_kg',
      header: 'Quantity (kg)',
      render: (value) => Number(value).toLocaleString('en-IN')
    },
    {
      key: 'price_per_kg',
      header: 'Price/kg',
      render: (value) => `₹${Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
    },
    {
      key: 'quality_grade',
      header: 'Quality',
      render: (value) => (
        <span className={`pill pill-${String(value).toLowerCase()}`}>{String(value)}</span>
      )
    },
    {
      key: 'certification_status',
      header: 'Certification',
      render: (value) => (
        <span className={`pill pill-${value}`}>{String(value)}</span>
      )
    },
    {
      key: 'harvest_date',
      header: 'Harvest Date',
      render: (value) => new Date(String(value)).toLocaleDateString('en-IN')
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button
            className="btn btn-sm btn-success"
            onClick={() => openOrderModal(row)}
          >
            Create Order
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
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Marketplace</h1>
        <button
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Add Crop
        </button>
      </div>

      <div className="card">
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                className="input"
                placeholder="Search by crop type or variety"
                value={filters.search || ''}
                onChange={(e) => handleFilterChange('search', e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Crop Type</label>
              <select
                className="select"
                value={filters.crop_type || ''}
                onChange={(e) => handleFilterChange('crop_type', e.target.value)}
              >
                <option value="">All</option>
                {CROP_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Location</label>
              <input
                type="text"
                className="input"
                placeholder="Filter by location"
                value={filters.location || ''}
                onChange={(e) => handleFilterChange('location', e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Min Price</label>
              <input
                type="number"
                className="input"
                placeholder="Min price per kg"
                value={filters.min_price || ''}
                onChange={(e) => handleFilterChange('min_price', Number(e.target.value))}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Max Price</label>
              <input
                type="number"
                className="input"
                placeholder="Max price per kg"
                value={filters.max_price || ''}
                onChange={(e) => handleFilterChange('max_price', Number(e.target.value))}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Quality</label>
              <select
                className="select"
                value={filters.quality_grade || ''}
                onChange={(e) => handleFilterChange('quality_grade', e.target.value)}
              >
                <option value="">All</option>
                {QUALITY_GRADE_OPTIONS.map(grade => (
                  <option key={grade} value={grade}>{grade}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Certification</label>
              <select
                className="select"
                value={filters.certification_status || ''}
                onChange={(e) => handleFilterChange('certification_status', e.target.value)}
              >
                <option value="">All</option>
                {CERTIFICATION_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <button
                className="btn btn-secondary"
                onClick={() => loadCrops(filters)}
              >
                Refresh
              </button>
            </div>
          </div>

          <DataTable
            data={crops}
            columns={columns}
            loading={loading}
            emptyMessage="No crop listings found"
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Add New Crop Listing</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Farmer *</label>
                  <select
                    className="form-select"
                    required
                    value={createForm.farmer_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, farmer_id: e.target.value }))}
                  >
                    <option value="">Select farmer</option>
                    {farmers.map(farmer => (
                      <option key={farmer.id} value={farmer.id}>{farmer.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Crop Type *</label>
                  <select
                    className="form-select"
                    required
                    value={createForm.crop_type}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, crop_type: e.target.value as any }))}
                  >
                    {CROP_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Variety *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.variety}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, variety: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Quantity (kg) *</label>
                  <input
                    type="number"
                    className="form-input"
                    required
                    min="0"
                    step="0.01"
                    value={createForm.quantity_kg}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, quantity_kg: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Price per kg *</label>
                  <input
                    type="number"
                    className="form-input"
                    required
                    min="0"
                    step="0.01"
                    value={createForm.price_per_kg}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, price_per_kg: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Harvest Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    required
                    value={createForm.harvest_date}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, harvest_date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Quality Grade *</label>
                  <select
                    className="form-select"
                    required
                    value={createForm.quality_grade}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, quality_grade: e.target.value as any }))}
                  >
                    {QUALITY_GRADE_OPTIONS.map(grade => (
                      <option key={grade} value={grade}>{grade}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.description}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Crop Listing</h2>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Farmer *</label>
                  <select
                    className="form-select"
                    required
                    value={editForm.farmer_id}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, farmer_id: e.target.value }))}
                  >
                    <option value="">Select farmer</option>
                    {farmers.map(farmer => (
                      <option key={farmer.id} value={farmer.id}>{farmer.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Crop Type *</label>
                  <select
                    className="form-select"
                    required
                    value={editForm.crop_type}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, crop_type: e.target.value as any }))}
                  >
                    {CROP_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Variety *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={editForm.variety}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, variety: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Quantity (kg) *</label>
                  <input
                    type="number"
                    className="form-input"
                    required
                    min="0"
                    step="0.01"
                    value={editForm.quantity_kg}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, quantity_kg: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Price per kg *</label>
                  <input
                    type="number"
                    className="form-input"
                    required
                    min="0"
                    step="0.01"
                    value={editForm.price_per_kg}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, price_per_kg: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Harvest Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    required
                    value={editForm.harvest_date}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, harvest_date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Quality Grade *</label>
                  <select
                    className="form-select"
                    required
                    value={editForm.quality_grade}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, quality_grade: e.target.value as any }))}
                  >
                    {QUALITY_GRADE_OPTIONS.map(grade => (
                      <option key={grade} value={grade}>{grade}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.description}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, description: e.target.value }))}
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

      {showOrderModal && orderingCrop && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Create Procurement Order</h2>
            </div>
            <form onSubmit={handleOrderSubmit}>
              <div className="modal-content">
                <div style={{ marginBottom: '1rem', padding: '1rem', background: 'var(--gray-50)', borderRadius: 'var(--border-radius)' }}>
                  <p><strong>Crop:</strong> {orderingCrop.crop_type} - {orderingCrop.variety}</p>
                  <p><strong>Farmer:</strong> {orderingCrop.farmer_name}</p>
                  <p><strong>Available:</strong> {orderingCrop.quantity_kg.toLocaleString('en-IN')} kg</p>
                  <p><strong>Price:</strong> ₹{orderingCrop.price_per_kg.toLocaleString('en-IN', { minimumFractionDigits: 2 })}/kg</p>
                </div>
                <div className="form-group">
                  <label className="form-label">Quantity Requested (kg) *</label>
                  <input
                    type="number"
                    className="form-input"
                    required
                    min="0"
                    max={orderingCrop.quantity_kg}
                    step="0.01"
                    value={orderForm.quantity_requested}
                    onChange={(e) => setOrderForm(prev => ({ ...prev, quantity_requested: Number(e.target.value) }))}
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
                    value={orderForm.offered_price_per_kg}
                    onChange={(e) => setOrderForm(prev => ({ ...prev, offered_price_per_kg: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Delivery Location</label>
                  <input
                    type="text"
                    className="form-input"
                    value={orderForm.delivery_location}
                    onChange={(e) => setOrderForm(prev => ({ ...prev, delivery_location: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Delivery Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={orderForm.delivery_date}
                    onChange={(e) => setOrderForm(prev => ({ ...prev, delivery_date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={orderForm.notes}
                    onChange={(e) => setOrderForm(prev => ({ ...prev, notes: e.target.value }))}
                  />
                </div>
                <div style={{ padding: '1rem', background: 'var(--gray-50)', borderRadius: 'var(--border-radius)' }}>
                  <p><strong>Total Amount:</strong> ₹{(orderForm.quantity_requested * orderForm.offered_price_per_kg).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowOrderModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-success"
                  disabled={submitting}
                >
                  {submitting ? 'Creating Order...' : 'Create Order'}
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

export default CropsPage