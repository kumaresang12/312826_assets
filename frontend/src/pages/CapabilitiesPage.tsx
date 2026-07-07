import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { 
  get_capabilities, 
  create_capability, 
  update_capability, 
  delete_capability,
  get_systems
} from '../api-client'
import type { 
  CapabilityResponse, 
  CapabilityRequest, 
  CapabilityListParams,
  CapabilityCategory,
  SystemResponse
} from '../types'
import { CAPABILITY_CATEGORY_OPTIONS } from '../types'

export default function CapabilitiesPage() {
  const [capabilities, setCapabilities] = useState<CapabilityResponse[]>([])
  const [systems, setSystems] = useState<SystemResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<CapabilityListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingCapability, setEditingCapability] = useState<CapabilityResponse | null>(null)
  const [formData, setFormData] = useState<CapabilityRequest>({
    name: '',
    description: '',
    category: 'automation',
    system_id: '',
    version: '',
    is_critical: false
  })
  const [submitting, setSubmitting] = useState(false)

  const loadCapabilities = async (params: CapabilityListParams = {}) => {
    try {
      setLoading(true)
      setError(null)
      const response = await get_capabilities(params)
      setCapabilities(response.items)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadSystems = async () => {
    try {
      const response = await get_systems()
      setSystems(response.items)
    } catch (err) {
      console.error('Failed to load systems:', err)
    }
  }

  useEffect(() => {
    loadCapabilities(filters)
    loadSystems()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof CapabilityListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value
    }))
  }

  const handleCreate = async () => {
    try {
      setSubmitting(true)
      const newCapability = await create_capability(formData)
      setCapabilities(prev => [newCapability, ...prev])
      setShowCreateModal(false)
      resetForm()
      setToast('Capability created successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = async () => {
    if (!editingCapability) return
    try {
      setSubmitting(true)
      const updatedCapability = await update_capability(editingCapability.id, formData)
      setCapabilities(prev => prev.map(c => c.id === updatedCapability.id ? updatedCapability : c))
      setEditingCapability(null)
      resetForm()
      setToast('Capability updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this capability?')) return
    try {
      await delete_capability(id)
      setCapabilities(prev => prev.filter(c => c.id !== id))
      setToast('Capability deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (capability: CapabilityResponse) => {
    setEditingCapability(capability)
    setFormData({
      name: capability.name,
      description: capability.description || '',
      category: capability.category,
      system_id: capability.system_id,
      version: capability.version || '',
      is_critical: capability.is_critical
    })
  }

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      category: 'automation',
      system_id: '',
      version: '',
      is_critical: false
    })
  }

  const closeModal = () => {
    setShowCreateModal(false)
    setEditingCapability(null)
    resetForm()
  }

  const getCategoryBadge = (category: CapabilityCategory) => {
    const badgeClass = {
      automation: 'badge-primary',
      quality: 'badge-success',
      monitoring: 'badge-warning',
      control: 'badge-secondary'
    }[category]
    return <span className={`badge ${badgeClass}`}>{category}</span>
  }

  const getCriticalBadge = (isCritical: boolean) => {
    return (
      <span className={`badge ${isCritical ? 'badge-danger' : 'badge-secondary'}`}>
        {isCritical ? 'Critical' : 'Standard'}
      </span>
    )
  }

  const columns: Column<CapabilityResponse>[] = [
    { key: 'name', header: 'Name' },
    { 
      key: 'category', 
      header: 'Category',
      render: (_, row) => getCategoryBadge(row.category)
    },
    { key: 'system_name', header: 'System' },
    { key: 'version', header: 'Version' },
    { 
      key: 'is_critical', 
      header: 'Priority',
      render: (_, row) => getCriticalBadge(row.is_critical)
    },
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
        <h1 className="page-title">System Capabilities</h1>
        <button 
          className="btn btn-primary" 
          onClick={() => setShowCreateModal(true)}
        >
          + Add Capability
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search capabilities..."
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Category</label>
          <select
            className="select"
            value={filters.category || ''}
            onChange={(e) => handleFilterChange('category', e.target.value)}
          >
            <option value="">All Categories</option>
            {CAPABILITY_CATEGORY_OPTIONS.map(category => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">System</label>
          <select
            className="select"
            value={filters.system_id || ''}
            onChange={(e) => handleFilterChange('system_id', e.target.value)}
          >
            <option value="">All Systems</option>
            {systems.map(system => (
              <option key={system.id} value={system.id}>{system.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <button 
            className="btn btn-secondary" 
            onClick={() => loadCapabilities(filters)}
            style={{ marginTop: '20px' }}
          >
            Refresh
          </button>
        </div>
      </div>

      <DataTable 
        data={capabilities}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No capabilities found."
      />

      {(showCreateModal || editingCapability) && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingCapability ? 'Edit Capability' : 'Create Capability'}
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
              <label className="form-label required">Category</label>
              <select
                className="form-select"
                value={formData.category}
                onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value as CapabilityCategory }))}
                required
              >
                {CAPABILITY_CATEGORY_OPTIONS.map(category => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label required">System</label>
              <select
                className="form-select"
                value={formData.system_id}
                onChange={(e) => setFormData(prev => ({ ...prev, system_id: e.target.value }))}
                required
              >
                <option value="">Select a system</option>
                {systems.map(system => (
                  <option key={system.id} value={system.id}>{system.name}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Version</label>
              <input
                type="text"
                className="form-input"
                value={formData.version}
                onChange={(e) => setFormData(prev => ({ ...prev, version: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label className="form-checkbox">
                <input
                  type="checkbox"
                  checked={formData.is_critical}
                  onChange={(e) => setFormData(prev => ({ ...prev, is_critical: e.target.checked }))}
                />
                Critical capability
              </label>
            </div>

            <div className="form-actions">
              <button className="btn btn-secondary" onClick={closeModal} disabled={submitting}>
                Cancel
              </button>
              <button 
                className="btn btn-primary" 
                onClick={editingCapability ? handleEdit : handleCreate}
                disabled={submitting || !formData.name || !formData.system_id}
              >
                {submitting ? 'Saving...' : editingCapability ? 'Update' : 'Create'}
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