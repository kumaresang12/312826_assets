import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_farmers, create_farmer, update_farmer, delete_farmer, verify_farmer } from '../api-client'
import type { FarmerResponse, FarmerRequest, FarmerListParams, VerifyFarmerRequest } from '../types'
import { PREFERRED_LANGUAGE_OPTIONS, VERIFICATION_STATUS_OPTIONS } from '../types'

function FarmersPage() {
  const [farmers, setFarmers] = useState<FarmerResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showVerifyModal, setShowVerifyModal] = useState(false)
  const [editingFarmer, setEditingFarmer] = useState<FarmerResponse | null>(null)
  const [verifyingFarmer, setVerifyingFarmer] = useState<FarmerResponse | null>(null)
  const [createForm, setCreateForm] = useState<FarmerRequest>({
    name: '',
    phone: '',
    location: '',
    preferred_language: 'en',
    bank_account_number: '',
    bank_ifsc_code: '',
    bank_name: ''
  })
  const [editForm, setEditForm] = useState<FarmerRequest | null>(null)
  const [verifyForm, setVerifyForm] = useState<VerifyFarmerRequest>({ otp_code: '' })
  const [filters, setFilters] = useState<FarmerListParams>({})
  const [toast, setToast] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const loadFarmers = async (params: FarmerListParams = {}) => {
    setLoading(true)
    try {
      const response = await get_farmers(params)
      setFarmers(response.results)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadFarmers(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof FarmerListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined
    }))
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const newFarmer = await create_farmer(createForm)
      setFarmers(prev => [newFarmer, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        name: '',
        phone: '',
        location: '',
        preferred_language: 'en',
        bank_account_number: '',
        bank_ifsc_code: '',
        bank_name: ''
      })
      setToast('Farmer created successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingFarmer || !editForm) return
    setSubmitting(true)
    try {
      const updatedFarmer = await update_farmer(editingFarmer.id, editForm)
      setFarmers(prev => prev.map(f => f.id === updatedFarmer.id ? updatedFarmer : f))
      setShowEditModal(false)
      setEditingFarmer(null)
      setEditForm(null)
      setToast('Farmer updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this farmer?')) return
    try {
      await delete_farmer(id)
      setFarmers(prev => prev.filter(f => f.id !== id))
      setToast('Farmer deleted successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!verifyingFarmer) return
    setSubmitting(true)
    try {
      const updatedFarmer = await verify_farmer(verifyingFarmer.id, verifyForm)
      setFarmers(prev => prev.map(f => f.id === updatedFarmer.id ? updatedFarmer : f))
      setShowVerifyModal(false)
      setVerifyingFarmer(null)
      setVerifyForm({ otp_code: '' })
      setToast('Farmer verified successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const openEditModal = (farmer: FarmerResponse) => {
    setEditingFarmer(farmer)
    setEditForm({
      name: farmer.name,
      phone: farmer.phone,
      location: farmer.location,
      preferred_language: farmer.preferred_language,
      bank_account_number: farmer.bank_account_number,
      bank_ifsc_code: farmer.bank_ifsc_code || '',
      bank_name: farmer.bank_name || ''
    })
    setShowEditModal(true)
  }

  const openVerifyModal = (farmer: FarmerResponse) => {
    setVerifyingFarmer(farmer)
    setShowVerifyModal(true)
  }

  const columns: Column<FarmerResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'phone', header: 'Phone' },
    { key: 'location', header: 'Location' },
    { key: 'preferred_language', header: 'Language' },
    {
      key: 'verification_status',
      header: 'Status',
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
          <button
            className="btn btn-sm btn-primary"
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
          {row.verification_status === 'pending' && (
            <button
              className="btn btn-sm btn-success"
              onClick={() => openVerifyModal(row)}
            >
              Verify
            </button>
          )}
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
        <h1 className="page-title">Farmers</h1>
        <button
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Add Farmer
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
                placeholder="Search by name or phone"
                value={filters.search || ''}
                onChange={(e) => handleFilterChange('search', e.target.value)}
              />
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
              <label className="filter-label">Status</label>
              <select
                className="select"
                value={filters.verification_status || ''}
                onChange={(e) => handleFilterChange('verification_status', e.target.value)}
              >
                <option value="">All</option>
                {VERIFICATION_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <button
                className="btn btn-secondary"
                onClick={() => loadFarmers(filters)}
              >
                Refresh
              </button>
            </div>
          </div>

          <DataTable
            data={farmers}
            columns={columns}
            loading={loading}
            emptyMessage="No farmers found"
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Add New Farmer</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input
                    type="tel"
                    className="form-input"
                    required
                    value={createForm.phone}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Location *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.location}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, location: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Preferred Language *</label>
                  <select
                    className="form-select"
                    required
                    value={createForm.preferred_language}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, preferred_language: e.target.value as any }))}
                  >
                    {PREFERRED_LANGUAGE_OPTIONS.map(lang => (
                      <option key={lang} value={lang}>{lang}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Bank Account Number *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.bank_account_number}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, bank_account_number: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Bank IFSC Code</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.bank_ifsc_code}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, bank_ifsc_code: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Bank Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.bank_name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, bank_name: e.target.value }))}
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
              <h2 className="modal-title">Edit Farmer</h2>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={editForm.name}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input
                    type="tel"
                    className="form-input"
                    required
                    value={editForm.phone}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, phone: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Location *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={editForm.location}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, location: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Preferred Language *</label>
                  <select
                    className="form-select"
                    required
                    value={editForm.preferred_language}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, preferred_language: e.target.value as any }))}
                  >
                    {PREFERRED_LANGUAGE_OPTIONS.map(lang => (
                      <option key={lang} value={lang}>{lang}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Bank Account Number *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={editForm.bank_account_number}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, bank_account_number: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Bank IFSC Code</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.bank_ifsc_code}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, bank_ifsc_code: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Bank Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.bank_name}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, bank_name: e.target.value }))}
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

      {showVerifyModal && verifyingFarmer && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Verify Farmer</h2>
            </div>
            <form onSubmit={handleVerifySubmit}>
              <div className="modal-content">
                <p>Enter OTP code to verify {verifyingFarmer.name}</p>
                <div className="form-group">
                  <label className="form-label">OTP Code *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    maxLength={6}
                    minLength={6}
                    value={verifyForm.otp_code}
                    onChange={(e) => setVerifyForm({ otp_code: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowVerifyModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-success"
                  disabled={submitting}
                >
                  {submitting ? 'Verifying...' : 'Verify'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast toast-error">
          {toast}
        </div>
      )}
    </div>
  )
}

export default FarmersPage