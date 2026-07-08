import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_modules, create_module, update_module, delete_module } from '../api-client'
import type { ModuleResponse, ModuleRequest, ModuleListParams } from '../types'
import { MODULE_STATUS_OPTIONS, MODULE_PRIORITY_OPTIONS } from '../types'

export default function ModulesPage() {
  const [modules, setModules] = useState<ModuleResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editingModule, setEditingModule] = useState<ModuleResponse | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)

  const [filters, setFilters] = useState<ModuleListParams>({})
  const [form, setForm] = useState<ModuleRequest>({
    name: '',
    description: '',
    java_technology: '',
    python_technology: '',
    priority: 'medium',
    status: 'pending',
    estimated_hours: undefined,
    completion_percentage: 0
  })

  const loadModules = async (params: ModuleListParams = {}) => {
    try {
      setError(null)
      const response = await get_modules(params)
      setModules(response.items)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadModules(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof ModuleListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined
    }))
  }

  const openCreateModal = () => {
    setEditingModule(null)
    setForm({
      name: '',
      description: '',
      java_technology: '',
      python_technology: '',
      priority: 'medium',
      status: 'pending',
      estimated_hours: undefined,
      completion_percentage: 0
    })
    setShowModal(true)
  }

  const openEditModal = (module: ModuleResponse) => {
    setEditingModule(module)
    setForm({
      name: module.name,
      description: module.description,
      java_technology: module.java_technology,
      python_technology: module.python_technology,
      priority: module.priority,
      status: module.status,
      estimated_hours: module.estimated_hours || undefined,
      completion_percentage: module.completion_percentage
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      if (editingModule) {
        const updated = await update_module(editingModule.id, form)
        setModules(prev => prev.map(m => m.id === updated.id ? updated : m))
        setToast('Module updated successfully')
      } else {
        const created = await create_module(form)
        setModules(prev => [...prev, created])
        setToast('Module created successfully')
      }
      setShowModal(false)
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this module?')) return
    setDeleting(id)
    try {
      await delete_module(id)
      setModules(prev => prev.filter(m => m.id !== id))
      setToast('Module deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setDeleting(null)
    }
  }

  const columns: Column<ModuleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'java_technology', header: 'Java Technology' },
    { key: 'python_technology', header: 'Python Technology' },
    { 
      key: 'priority', 
      header: 'Priority',
      render: (value) => (
        <span className={`status-pill priority-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    {
      key: 'completion_percentage',
      header: 'Progress',
      render: (value) => (
        <div className="progress-bar">
          <div 
            className="progress-fill"
            style={{ width: `${value}%` }}
          />
        </div>
      )
    },
    {
      key: 'estimated_hours',
      header: 'Est. Hours',
      render: (value) => value ? String(value) : '-'
    }
  ]

  if (loading) {
    return <div className="loading">Loading modules...</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Modules</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-secondary btn-icon"
            onClick={() => loadModules(filters)}
            title="Refresh"
          >
            ↻
          </button>
          <button className="btn btn-primary" onClick={openCreateModal}>
            + Add Module
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select 
            className="filter-select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Status</option>
            {MODULE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>
                {status.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select 
            className="filter-select"
            value={filters.priority || ''}
            onChange={(e) => handleFilterChange('priority', e.target.value)}
          >
            <option value="">All Priorities</option>
            {MODULE_PRIORITY_OPTIONS.map(priority => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Technology</label>
          <input 
            type="text"
            className="filter-input"
            placeholder="Filter by technology"
            value={filters.technology || ''}
            onChange={(e) => handleFilterChange('technology', e.target.value)}
          />
        </div>

        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input 
            type="text"
            className="filter-input"
            placeholder="Search modules"
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
      </div>

      {error && (
        <div className="error">
          Error: {error}
        </div>
      )}

      <DataTable 
        data={modules}
        columns={columns}
        actions={(module) => (
          <div style={{ display: 'flex', gap: '0.25rem' }}>
            <button 
              className="btn btn-secondary btn-icon"
              onClick={() => openEditModal(module)}
              title="Edit"
            >
              ✎
            </button>
            <button 
              className="btn btn-secondary btn-icon"
              onClick={() => handleDelete(module.id)}
              disabled={deleting === module.id}
              title="Delete"
            >
              {deleting === module.id ? '...' : '🗑'}
            </button>
          </div>
        )}
      />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingModule ? 'Edit Module' : 'Create Module'}
              </h2>
              <button className="close-btn" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input 
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea 
                  className="form-textarea"
                  value={form.description}
                  onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Java Technology *</label>
                <input 
                  type="text"
                  className="form-input"
                  value={form.java_technology}
                  onChange={(e) => setForm(prev => ({ ...prev, java_technology: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Python Technology *</label>
                <input 
                  type="text"
                  className="form-input"
                  value={form.python_technology}
                  onChange={(e) => setForm(prev => ({ ...prev, python_technology: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Priority *</label>
                <select 
                  className="form-select"
                  value={form.priority}
                  onChange={(e) => setForm(prev => ({ ...prev, priority: e.target.value as any }))}
                  required
                >
                  {MODULE_PRIORITY_OPTIONS.map(priority => (
                    <option key={priority} value={priority}>
                      {priority}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input 
                  type="number"
                  className="form-input"
                  value={form.estimated_hours || ''}
                  onChange={(e) => setForm(prev => ({ 
                    ...prev, 
                    estimated_hours: e.target.value ? Number(e.target.value) : undefined 
                  }))}
                  min="0"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Completion Percentage</label>
                <input 
                  type="number"
                  className="form-input"
                  value={form.completion_percentage}
                  onChange={(e) => setForm(prev => ({ 
                    ...prev, 
                    completion_percentage: Number(e.target.value) 
                  }))}
                  min="0"
                  max="100"
                />
              </div>

              <div className="form-actions">
                <button 
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : editingModule ? 'Update' : 'Create'}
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