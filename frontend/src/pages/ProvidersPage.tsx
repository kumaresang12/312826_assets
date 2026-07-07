import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_providers, create_provider, update_provider, delete_provider } from '../api-client'
import type { ProviderResponse, ProviderListParams, CreateProviderRequest, UpdateProviderRequest } from '../types'
import { PROVIDER_SPECIALTY_OPTIONS, PROVIDER_STATUS_OPTIONS } from '../types'

export default function ProvidersPage() {
  const [providers, setProviders] = useState<ProviderResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingProvider, setEditingProvider] = useState<ProviderResponse | null>(null)
  const [createForm, setCreateForm] = useState<CreateProviderRequest>({
    first_name: '',
    last_name: '',
    specialty: 'internal_medicine',
    license_number: '',
    phone: null,
    email: null,
    department: null,
    status: 'active'
  })
  const [editForm, setEditForm] = useState<UpdateProviderRequest | null>(null)
  const [searchParams, setSearchParams] = useSearchParams()
  const [filters, setFilters] = useState<ProviderListParams>({
    search: searchParams.get('search') || '',
    specialty: (searchParams.get('specialty') as any) || '',
    status: (searchParams.get('status') as any) || '',
    page: Number(searchParams.get('page')) || 1,
    page_size: 20
  })
  const navigate = useNavigate()

  const loadProviders = async (params: ProviderListParams = filters) => {
    try {
      setLoading(true)
      setError(null)
      const cleanParams = Object.fromEntries(
        Object.entries(params).filter(([_, v]) => v !== '' && v !== null && v !== undefined)
      )
      const data = await get_providers(cleanParams)
      setProviders(data.providers)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProviders()
  }, [])

  useEffect(() => {
    loadProviders(filters)
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== '' && v !== null && v !== undefined) {
        params.set(k, String(v))
      }
    })
    setSearchParams(params)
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
      await create_provider(createForm)
      setShowCreateModal(false)
      setCreateForm({
        first_name: '',
        last_name: '',
        specialty: 'internal_medicine',
        license_number: '',
        phone: null,
        email: null,
        department: null,
        status: 'active'
      })
      setToast('Provider created successfully')
      loadProviders()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingProvider || !editForm) return
    try {
      await update_provider(editingProvider.id, editForm)
      setShowEditModal(false)
      setEditingProvider(null)
      setEditForm(null)
      setToast('Provider updated successfully')
      loadProviders()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (provider: ProviderResponse) => {
    if (!window.confirm(`Are you sure you want to delete provider ${provider.full_name}?`)) {
      return
    }
    try {
      await delete_provider(provider.id)
      setToast('Provider deleted successfully')
      loadProviders()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = (provider: ProviderResponse) => {
    setEditingProvider(provider)
    setEditForm({
      first_name: provider.first_name,
      last_name: provider.last_name,
      specialty: provider.specialty,
      license_number: provider.license_number,
      phone: provider.phone,
      email: provider.email,
      department: provider.department,
      status: provider.status
    })
    setShowEditModal(true)
  }

  const getStatusPill = (status: string) => {
    switch (status) {
      case 'active': return <span className="status-pill status-active">Active</span>
      case 'inactive': return <span className="status-pill status-inactive">Inactive</span>
      default: return <span className="status-pill status-inactive">{status}</span>
    }
  }

  const formatSpecialty = (specialty: string) => {
    return specialty.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
  }

  const columns: Column<ProviderResponse>[] = [
    { key: 'full_name', header: 'Name' },
    {
      key: 'specialty',
      header: 'Specialty',
      render: (value) => formatSpecialty(String(value))
    },
    { key: 'license_number', header: 'License Number' },
    { key: 'department', header: 'Department' },
    { key: 'patient_count', header: 'Patient Count' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => getStatusPill(String(value))
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            className="btn btn-sm btn-primary"
            onClick={() => navigate(`/providers/${row.id}`)}
          >
            View Details
          </button>
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => handleEdit(row)}
          >
            Edit
          </button>
          <button
            className="btn btn-sm btn-danger"
            onClick={() => handleDelete(row)}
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
        <h1 className="page-title">Providers</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => loadProviders()}>
            Refresh
          </button>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Add Provider
          </button>
        </div>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Filters</h3>
        </div>
        <div className="card-content">
          <div className="filters">
            <div className="form-group">
              <label className="form-label">Search</label>
              <input
                type="text"
                className="form-input"
                placeholder="Search by name or specialty"
                value={filters.search || ''}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Specialty</label>
              <select
                className="form-select"
                value={filters.specialty || ''}
                onChange={(e) => setFilters({ ...filters, specialty: e.target.value as any })}
              >
                <option value="">All Specialties</option>
                {PROVIDER_SPECIALTY_OPTIONS.map(specialty => (
                  <option key={specialty} value={specialty}>{formatSpecialty(specialty)}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="form-select"
                value={filters.status || ''}
                onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
              >
                <option value="">All</option>
                {PROVIDER_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Healthcare Providers</h3>
        </div>
        <div className="card-content">
          {loading ? (
            <div className="loading">Loading providers...</div>
          ) : (
            <DataTable data={providers} columns={columns} />
          )}
        </div>
      </div>

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Add New Provider</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={createForm.first_name}
                      onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={createForm.last_name}
                      onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Specialty *</label>
                    <select
                      className="form-select"
                      required
                      value={createForm.specialty}
                      onChange={(e) => setCreateForm({ ...createForm, specialty: e.target.value as any })}
                    >
                      {PROVIDER_SPECIALTY_OPTIONS.map(specialty => (
                        <option key={specialty} value={specialty}>{formatSpecialty(specialty)}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">License Number *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={createForm.license_number}
                      onChange={(e) => setCreateForm({ ...createForm, license_number: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={createForm.phone || ''}
                      onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="form-input"
                      value={createForm.email || ''}
                      onChange={(e) => setCreateForm({ ...createForm, email: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Department</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.department || ''}
                      onChange={(e) => setCreateForm({ ...createForm, department: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={createForm.status}
                      onChange={(e) => setCreateForm({ ...createForm, status: e.target.value as any })}
                    >
                      {PROVIDER_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Provider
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
              <h3 className="modal-title">Edit Provider</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={editForm.first_name}
                      onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={editForm.last_name}
                      onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Specialty *</label>
                    <select
                      className="form-select"
                      required
                      value={editForm.specialty}
                      onChange={(e) => setEditForm({ ...editForm, specialty: e.target.value as any })}
                    >
                      {PROVIDER_SPECIALTY_OPTIONS.map(specialty => (
                        <option key={specialty} value={specialty}>{formatSpecialty(specialty)}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">License Number *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={editForm.license_number}
                      onChange={(e) => setEditForm({ ...editForm, license_number: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={editForm.phone || ''}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="form-input"
                      value={editForm.email || ''}
                      onChange={(e) => setEditForm({ ...editForm, email: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Department</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.department || ''}
                      onChange={(e) => setEditForm({ ...editForm, department: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={editForm.status}
                      onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                    >
                      {PROVIDER_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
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
                  Update Provider
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  )
}