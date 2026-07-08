import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { get_services, create_service, update_service, delete_service } from '../api-client'
import DataTable, { Column } from '../components/DataTable'
import type { ServiceResponse, ServiceListParams, CreateServiceInput, UpdateServiceInput } from '../types'
import { SERVICE_STATUS_OPTIONS } from '../types'

export default function ServicesPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [services, setServices] = useState<ServiceResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingService, setEditingService] = useState<ServiceResponse | null>(null)
  const [createForm, setCreateForm] = useState<CreateServiceInput>({
    name: '',
    team: '',
    java_repo_url: '',
    go_repo_url: '',
    status: 'planning'
  })
  const [editForm, setEditForm] = useState<UpdateServiceInput>({})
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const [filters, setFilters] = useState<ServiceListParams>({
    status: searchParams.get('status') as any || undefined,
    team: searchParams.get('team') || undefined,
    page: Number(searchParams.get('page')) || 1,
    page_size: 20
  })

  useEffect(() => {
    const newParams = new URLSearchParams()
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        newParams.set(key, String(value))
      }
    })
    setSearchParams(newParams)
  }, [filters, setSearchParams])

  useEffect(() => {
    loadServices()
  }, [filters])

  const loadServices = async () => {
    try {
      setLoading(true)
      const data = await get_services(filters)
      setServices(data.items)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async () => {
    try {
      setSaving(true)
      await create_service(createForm)
      setShowCreateModal(false)
      setCreateForm({
        name: '',
        team: '',
        java_repo_url: '',
        go_repo_url: '',
        status: 'planning'
      })
      setToast('Service created successfully')
      loadServices()
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (service: ServiceResponse) => {
    setEditingService(service)
    setEditForm(service)
    setShowEditModal(true)
  }

  const handleUpdate = async () => {
    if (!editingService) return
    try {
      setSaving(true)
      await update_service(editingService.id, editForm as any)
      setShowEditModal(false)
      setEditingService(null)
      setToast('Service updated successfully')
      loadServices()
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (service: ServiceResponse) => {
    if (!window.confirm(`Are you sure you want to delete "${service.name}"?`)) return
    try {
      setDeleting(service.id)
      await delete_service(service.id)
      setToast('Service deleted successfully')
      loadServices()
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setDeleting(null)
    }
  }

  const handleStatusChange = async (service: ServiceResponse, newStatus: string) => {
    try {
      await update_service(service.id, { ...service, status: newStatus as any })
      loadServices()
      setToast('Status updated')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const columns: Column<ServiceResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'team', header: 'Team' },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <select
          className={`pill ${row.status}`}
          value={row.status}
          onChange={(e) => handleStatusChange(row, e.target.value)}
        >
          {SERVICE_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status.replace('_', ' ')}</option>
          ))}
        </select>
      )
    },
    {
      key: 'test_coverage',
      header: 'Test Coverage',
      render: (value) => value ? `${value}%` : 'N/A'
    },
    {
      key: 'performance_improvement',
      header: 'Performance',
      render: (value) => value ? `${value}%` : 'N/A'
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(value as string).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="button" onClick={() => navigate(`/services/${row.id}`)}>
            Details
          </button>
          <button className="icon-button" onClick={() => handleEdit(row)}>
            ✏️
          </button>
          <button
            className="icon-button"
            onClick={() => handleDelete(row)}
            disabled={deleting === row.id}
          >
            {deleting === row.id ? '⏳' : '🗑️'}
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}

      <div className="page-header">
        <h1 className="page-title">Services</h1>
        <p className="page-subtitle">Manage Java-to-Go migration services</p>
      </div>

      <div className="controls">
        <div className="filters">
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any || undefined }))}
          >
            <option value="">All Statuses</option>
            {SERVICE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status.replace('_', ' ')}</option>
            ))}
          </select>
          <input
            type="text"
            className="input"
            placeholder="Filter by team..."
            value={filters.team || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, team: e.target.value || undefined }))}
          />
        </div>
        <button className="button" onClick={loadServices}>
          🔄 Refresh
        </button>
        <button className="button primary" onClick={() => setShowCreateModal(true)}>
          + Add Service
        </button>
      </div>

      <DataTable
        data={services}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No services found"
      />

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Create Service</h3>
            </div>
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input
                type="text"
                className="form-input"
                value={createForm.name}
                onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                value={createForm.description || ''}
                onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Team *</label>
              <input
                type="text"
                className="form-input"
                value={createForm.team}
                onChange={(e) => setCreateForm(prev => ({ ...prev, team: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="form-input"
                value={createForm.status}
                onChange={(e) => setCreateForm(prev => ({ ...prev, status: e.target.value as any }))}
              >
                {SERVICE_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Java Repository URL *</label>
              <input
                type="url"
                className="form-input"
                value={createForm.java_repo_url}
                onChange={(e) => setCreateForm(prev => ({ ...prev, java_repo_url: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Go Repository URL *</label>
              <input
                type="url"
                className="form-input"
                value={createForm.go_repo_url}
                onChange={(e) => setCreateForm(prev => ({ ...prev, go_repo_url: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Test Coverage (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                className="form-input"
                value={createForm.test_coverage || ''}
                onChange={(e) => setCreateForm(prev => ({ ...prev, test_coverage: Number(e.target.value) || undefined }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Performance Improvement (%)</label>
              <input
                type="number"
                className="form-input"
                value={createForm.performance_improvement || ''}
                onChange={(e) => setCreateForm(prev => ({ ...prev, performance_improvement: Number(e.target.value) || undefined }))}
              />
            </div>
            <div className="form-actions">
              <button className="button" onClick={() => setShowCreateModal(false)}>
                Cancel
              </button>
              <button className="button primary" onClick={handleCreate} disabled={saving}>
                {saving ? 'Creating...' : 'Create Service'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editingService && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Service</h3>
            </div>
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input
                type="text"
                className="form-input"
                value={editForm.name || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                value={editForm.description || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Team *</label>
              <input
                type="text"
                className="form-input"
                value={editForm.team || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, team: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="form-input"
                value={editForm.status || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as any }))}
              >
                <option value="">Select status</option>
                {SERVICE_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Java Repository URL *</label>
              <input
                type="url"
                className="form-input"
                value={editForm.java_repo_url || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, java_repo_url: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Go Repository URL *</label>
              <input
                type="url"
                className="form-input"
                value={editForm.go_repo_url || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, go_repo_url: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Test Coverage (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                className="form-input"
                value={editForm.test_coverage || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, test_coverage: Number(e.target.value) || undefined }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Performance Improvement (%)</label>
              <input
                type="number"
                className="form-input"
                value={editForm.performance_improvement || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, performance_improvement: Number(e.target.value) || undefined }))}
              />
            </div>
            <div className="form-actions">
              <button className="button" onClick={() => setShowEditModal(false)}>
                Cancel
              </button>
              <button className="button primary" onClick={handleUpdate} disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}