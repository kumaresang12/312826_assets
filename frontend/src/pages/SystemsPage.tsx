import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { 
  get_systems, 
  create_system, 
  update_system, 
  delete_system 
} from '../api-client'
import type { 
  SystemResponse, 
  SystemRequest, 
  SystemListParams,
  SystemType,
  SystemStatus
} from '../types'
import { SYSTEM_TYPE_OPTIONS, SYSTEM_STATUS_OPTIONS } from '../types'

export default function SystemsPage() {
  const [systems, setSystems] = useState<SystemResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<SystemListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingSystem, setEditingSystem] = useState<SystemResponse | null>(null)
  const [formData, setFormData] = useState<SystemRequest>({
    name: '',
    description: '',
    type: 'production',
    status: 'active',
    location: '',
    capacity: undefined
  })
  const [submitting, setSubmitting] = useState(false)

  const loadSystems = async (params: SystemListParams = {}) => {
    try {
      setLoading(true)
      setError(null)
      const response = await get_systems(params)
      setSystems(response.items)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSystems(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof SystemListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value
    }))
  }

  const handleCreate = async () => {
    try {
      setSubmitting(true)
      const newSystem = await create_system(formData)
      setSystems(prev => [newSystem, ...prev])
      setShowCreateModal(false)
      resetForm()
      setToast('System created successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = async () => {
    if (!editingSystem) return
    try {
      setSubmitting(true)
      const updatedSystem = await update_system(editingSystem.id, formData)
      setSystems(prev => prev.map(s => s.id === updatedSystem.id ? updatedSystem : s))
      setEditingSystem(null)
      resetForm()
      setToast('System updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this system?')) return
    try {
      await delete_system(id)
      setSystems(prev => prev.filter(s => s.id !== id))
      setToast('System deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (system: SystemResponse) => {
    setEditingSystem(system)
    setFormData({
      name: system.name,
      description: system.description || '',
      type: system.type,
      status: system.status,
      location: system.location,
      capacity: system.capacity
    })
  }

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      type: 'production',
      status: 'active',
      location: '',
      capacity: undefined
    })
  }

  const closeModal = () => {
    setShowCreateModal(false)
    setEditingSystem(null)
    resetForm()
  }

  const getStatusBadge = (status: SystemStatus) => {
    const badgeClass = {
      active: 'badge-success',
      maintenance: 'badge-warning',
      offline: 'badge-danger'
    }[status]
    return <span className={`badge ${badgeClass}`}>{status}</span>
  }

  const getTypeBadge = (type: SystemType) => {
    const badgeClass = {
      production: 'badge-primary',
      testing: 'badge-warning',
      development: 'badge-secondary'
    }[type]
    return <span className={`badge ${badgeClass}`}>{type}</span>
  }

  const columns: Column<SystemResponse>[] = [
    { key: 'name', header: 'Name' },
    { 
      key: 'type', 
      header: 'Type',
      render: (_, row) => getTypeBadge(row.type)
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (_, row) => getStatusBadge(row.status)
    },
    { key: 'location', header: 'Location' },
    { key: 'capacity', header: 'Capacity' },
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
          <button 
            className="btn btn-sm btn-secondary" 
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
        <h1 className="page-title">Manufacturing Systems</h1>
        <button 
          className="btn btn-primary" 
          onClick={() => setShowCreateModal(true)}
        >
          + Add System
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search systems..."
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
            <option value="">All Statuses</option>
            {SYSTEM_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select
            className="select"
            value={filters.type || ''}
            onChange={(e) => handleFilterChange('type', e.target.value)}
          >
            <option value="">All Types</option>
            {SYSTEM_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <button 
            className="btn btn-secondary" 
            onClick={() => loadSystems(filters)}
            style={{ marginTop: '20px' }}
          >
            Refresh
          </button>
        </div>
      </div>

      <DataTable 
        data={systems}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No systems found."
      />

      {(showCreateModal || editingSystem) && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingSystem ? 'Edit System' : 'Create System'}
              </h2>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>
            
            <div className="form-group">
              <label className="form-label required">Name</label>
              <input
                type="text"
                className="form-input"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label className="form-label required">Type</label>
              <select
                className="form-select"
                value={formData.type}
                onChange={(e) => setFormData(prev => ({ ...prev, type: e.target.value as SystemType }))}
                required
              >
                {SYSTEM_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label required">Status</label>
              <select
                className="form-select"
                value={formData.status}
                onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as SystemStatus }))}
                required
              >
                {SYSTEM_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label required">Location</label>
              <input
                type="text"
                className="form-input"
                value={formData.location}
                onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Capacity</label>
              <input
                type="number"
                className="form-input"
                value={formData.capacity || ''}
                onChange={(e) => setFormData(prev => ({ 
                  ...prev, 
                  capacity: e.target.value ? Number(e.target.value) : undefined 
                }))}
                min="0"
              />
            </div>

            <div className="form-actions">
              <button className="btn btn-secondary" onClick={closeModal} disabled={submitting}>
                Cancel
              </button>
              <button 
                className="btn btn-primary" 
                onClick={editingSystem ? handleEdit : handleCreate}
                disabled={submitting || !formData.name || !formData.location}
              >
                {submitting ? 'Saving...' : editingSystem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}