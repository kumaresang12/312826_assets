import { useEffect, useState } from 'react'
import { get_services, create_service, update_service, delete_service } from '../api-client'
import { PRIORITY_OPTIONS, SERVICE_STATUS_OPTIONS } from '../types'
import type { ServiceResponse, ServiceRequest, ServiceListParams } from '../types'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'

export default function ServicesPage() {
  const [services, setServices] = useState<ServiceResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<ServiceListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingService, setEditingService] = useState<ServiceResponse | null>(null)
  const [formData, setFormData] = useState<ServiceRequest>({
    name: '',
    description: '',
    priority: '1',
    complexity_score: 1,
    java_ee_components: '',
    target_architecture: '',
    estimated_effort_days: 0,
    assigned_team: ''
  })

  const loadServices = async (params: ServiceListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_services(params)
      setServices(response.items)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadServices(filters)
  }, [filters])

  const handleFilterChange = (key: keyof ServiceListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === 'All' ? undefined : value
    }))
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newService = await create_service(formData)
      setServices(prev => [...prev, newService])
      setShowCreateModal(false)
      setFormData({
        name: '',
        description: '',
        priority: '1',
        complexity_score: 1,
        java_ee_components: '',
        target_architecture: '',
        estimated_effort_days: 0,
        assigned_team: ''
      })
      setToast('Service created successfully')
      setTimeout(() => setToast(null), 3000)
    } catch (e) {
      setToast((e as Error).message)
      setTimeout(() => setToast(null), 3000)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingService) return
    try {
      const updatedService = await update_service(editingService.id, formData)
      setServices(prev => prev.map(s => s.id === updatedService.id ? updatedService : s))
      setShowEditModal(false)
      setEditingService(null)
      setToast('Service updated successfully')
      setTimeout(() => setToast(null), 3000)
    } catch (e) {
      setToast((e as Error).message)
      setTimeout(() => setToast(null), 3000)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this service?')) return
    try {
      await delete_service(id)
      setServices(prev => prev.filter(s => s.id !== id))
      setToast('Service deleted successfully')
      setTimeout(() => setToast(null), 3000)
    } catch (e) {
      setToast((e as Error).message)
      setTimeout(() => setToast(null), 3000)
    }
  }

  const openEditModal = (service: ServiceResponse) => {
    setEditingService(service)
    setFormData({
      name: service.name,
      description: service.description,
      priority: service.priority,
      complexity_score: service.complexity_score,
      java_ee_components: service.java_ee_components,
      target_architecture: service.target_architecture,
      estimated_effort_days: service.estimated_effort_days,
      assigned_team: service.assigned_team
    })
    setShowEditModal(true)
  }

  const renderProgressBar = (percentage: number) => {
    const getProgressRange = (p: number) => {
      if (p < 25) return 'low'
      if (p < 75) return 'medium'
      return 'high'
    }

    return (
      <div className="progress-bar">
        <div 
          className="progress-fill" 
          style={{ width: `${percentage}%` }}
          data-progress={percentage === 0 ? '0' : undefined}
          data-progress-range={percentage > 0 ? getProgressRange(percentage) : undefined}
        />
      </div>
    )
  }

  const columns: Column<ServiceResponse>[] = [
    { key: 'name', header: 'Name' },
    { 
      key: 'priority', 
      header: 'Priority',
      render: (value) => (
        <span className={`pill pill-priority-${value}`}>
          Priority {value}
        </span>
      )
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => (
        <span className={`pill pill-status-${value}`}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    { 
      key: 'progress_percentage', 
      header: 'Progress',
      render: (value) => (
        <div>
          {renderProgressBar(Number(value))}
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            {value}%
          </span>
        </div>
      )
    },
    { key: 'complexity_score', header: 'Complexity' },
    { key: 'assigned_team', header: 'Team' },
    { key: 'estimated_effort_days', header: 'Est. Days' }
  ]

  if (loading) return <div className="loading">Loading services...</div>
  if (error) return <div className="error">Error: {error}</div>

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Services</h2>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Service
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select 
            className="select"
            value={filters.priority || 'All'}
            onChange={(e) => handleFilterChange('priority', e.target.value)}
          >
            <option value="All">All</option>
            {PRIORITY_OPTIONS.map(p => (
              <option key={p} value={p}>Priority {p}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select 
            className="select"
            value={filters.status || 'All'}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="All">All</option>
            {SERVICE_STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="card">
        <DataTable
          data={services}
          columns={columns}
          actions={(service) => (
            <>
              <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(service)}>
                Edit
              </button>
              <button className="btn btn-sm btn-danger" onClick={() => handleDelete(service.id)}>
                Delete
              </button>
            </>
          )}
        />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Service</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="form-required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="textarea"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Priority <span className="form-required">*</span></label>
                  <select
                    className="form-input"
                    required
                    value={formData.priority}
                    onChange={(e) => setFormData(prev => ({ ...prev, priority: e.target.value as '1' | '2' | '3' }))}
                  >
                    {PRIORITY_OPTIONS.map(p => (
                      <option key={p} value={p}>Priority {p}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Complexity Score (1-10) <span className="form-required">*</span></label>
                  <input
                    type="number"
                    className="form-input"
                    required
                    min="1"
                    max="10"
                    value={formData.complexity_score}
                    onChange={(e) => setFormData(prev => ({ ...prev, complexity_score: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Java EE Components</label>
                  <textarea
                    className="textarea"
                    value={formData.java_ee_components}
                    onChange={(e) => setFormData(prev => ({ ...prev, java_ee_components: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Architecture</label>
                  <textarea
                    className="textarea"
                    value={formData.target_architecture}
                    onChange={(e) => setFormData(prev => ({ ...prev, target_architecture: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Effort (days)</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    value={formData.estimated_effort_days}
                    onChange={(e) => setFormData(prev => ({ ...prev, estimated_effort_days: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned Team</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.assigned_team}
                    onChange={(e) => setFormData(prev => ({ ...prev, assigned_team: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Service</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="form-required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="textarea"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Priority <span className="form-required">*</span></label>
                  <select
                    className="form-input"
                    required
                    value={formData.priority}
                    onChange={(e) => setFormData(prev => ({ ...prev, priority: e.target.value as '1' | '2' | '3' }))}
                  >
                    {PRIORITY_OPTIONS.map(p => (
                      <option key={p} value={p}>Priority {p}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Complexity Score (1-10) <span className="form-required">*</span></label>
                  <input
                    type="number"
                    className="form-input"
                    required
                    min="1"
                    max="10"
                    value={formData.complexity_score}
                    onChange={(e) => setFormData(prev => ({ ...prev, complexity_score: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Java EE Components</label>
                  <textarea
                    className="textarea"
                    value={formData.java_ee_components}
                    onChange={(e) => setFormData(prev => ({ ...prev, java_ee_components: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Architecture</label>
                  <textarea
                    className="textarea"
                    value={formData.target_architecture}
                    onChange={(e) => setFormData(prev => ({ ...prev, target_architecture: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Effort (days)</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    value={formData.estimated_effort_days}
                    onChange={(e) => setFormData(prev => ({ ...prev, estimated_effort_days: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned Team</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.assigned_team}
                    onChange={(e) => setFormData(prev => ({ ...prev, assigned_team: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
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

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}