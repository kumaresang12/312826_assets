import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { 
  get_components, 
  create_component, 
  update_component, 
  delete_component,
  get_projects
} from '../api-client'
import type { 
  ComponentResponse, 
  ComponentCreateRequest, 
  ComponentUpdateRequest,
  ComponentListParams,
  ComponentStatus,
  Priority,
  ProjectResponse
} from '../types'
import { COMPONENT_STATUS_OPTIONS, PRIORITY_OPTIONS, COMPONENT_TYPE_OPTIONS } from '../types'

export default function ComponentsPage() {
  const [components, setComponents] = useState<ComponentResponse[]>([])
  const [projects, setProjects] = useState<ProjectResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<ComponentListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedComponent, setSelectedComponent] = useState<ComponentResponse | null>(null)
  const [createForm, setCreateForm] = useState<ComponentCreateRequest>({
    project_id: '',
    name: '',
    description: '',
    php_path: '',
    jakarta_path: '',
    component_type: 'controller',
    priority: 'medium',
    estimated_hours: 0
  })
  const [editForm, setEditForm] = useState<ComponentUpdateRequest>({})
  const [toast, setToast] = useState<string | null>(null)
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    filters: true
  })

  useEffect(() => {
    loadProjects()
  }, [])

  useEffect(() => {
    loadData()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadProjects = async () => {
    try {
      const response = await get_projects()
      setProjects(response.projects)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const loadData = async () => {
    setLoading(true)
    try {
      const response = await get_components(filters)
      setComponents(response.components)
    } catch (error) {
      setToast((error as Error).message)
    }
    setLoading(false)
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newComponent = await create_component(createForm)
      setComponents(prev => [newComponent, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        project_id: '',
        name: '',
        description: '',
        php_path: '',
        jakarta_path: '',
        component_type: 'controller',
        priority: 'medium',
        estimated_hours: 0
      })
      setToast('Component created successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedComponent) return
    try {
      const updatedComponent = await update_component(selectedComponent.id, editForm)
      setComponents(prev => prev.map(c => c.id === updatedComponent.id ? updatedComponent : c))
      setShowEditModal(false)
      setSelectedComponent(null)
      setEditForm({})
      setToast('Component updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleDelete = async (component: ComponentResponse) => {
    if (!window.confirm(`Delete component "${component.name}"?`)) return
    try {
      await delete_component(component.id)
      setComponents(prev => prev.filter(c => c.id !== component.id))
      setToast('Component deleted successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const openEditModal = (component: ComponentResponse) => {
    setSelectedComponent(component)
    setEditForm({
      name: component.name,
      description: component.description,
      jakarta_path: component.jakarta_path,
      status: component.status,
      priority: component.priority,
      estimated_hours: component.estimated_hours,
      actual_hours: component.actual_hours,
      notes: component.notes
    })
    setShowEditModal(true)
  }

  const getCoverageColor = (coverage: number) => {
    if (coverage < 30) return 'progress-low'
    if (coverage < 70) return 'progress-medium'
    return 'progress-high'
  }

  const handlePriorityFilter = (priority: Priority) => {
    const currentPriorities = filters.priority || []
    const newPriorities = currentPriorities.includes(priority)
      ? currentPriorities.filter(p => p !== priority)
      : [...currentPriorities, priority]
    setFilters(prev => ({ ...prev, priority: newPriorities.length > 0 ? newPriorities : undefined }))
  }

  const columns: Column<ComponentResponse>[] = [
    {
      key: 'name',
      header: 'Name'
    },
    {
      key: 'project_name',
      header: 'Project'
    },
    {
      key: 'component_type',
      header: 'Type'
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <div className={`status-pill status-${value}`}>
          {String(value)}
        </div>
      )
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (value) => (
        <div className={`status-pill priority-${value}`}>
          {String(value)}
        </div>
      )
    },
    {
      key: 'test_coverage',
      header: 'Coverage',
      render: (value) => (
        <div className="progress-bar">
          <div 
            className={`progress-fill ${getCoverageColor(Number(value))}`}
            style={{ width: `${value}%` }}
          />
        </div>
      )
    },
    {
      key: 'estimated_hours',
      header: 'Est. Hours'
    },
    {
      key: 'updated_at',
      header: 'Updated',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button 
            className="button button-secondary button-sm"
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
          <button 
            className="button button-danger button-sm"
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
        <h1 className="page-title">Components</h1>
        <button 
          className="button button-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Add Component
        </button>
      </div>

      <div className="card filters-section">
        <div 
          className="filters-header"
          onClick={() => setOpenSections(prev => ({ ...prev, filters: !prev.filters }))}
        >
          <h3 className="filters-title">Filters</h3>
        </div>
        {openSections.filters && (
          <div className="filters-content">
            <div className="form-group">
              <label className="form-label">Project</label>
              <select 
                className="form-select"
                value={filters.project_id || ''}
                onChange={(e) => setFilters(prev => ({ 
                  ...prev, 
                  project_id: e.target.value || undefined 
                }))}
              >
                <option value="">All Projects</option>
                {projects.map(project => (
                  <option key={project.id} value={project.id}>{project.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select 
                className="form-select"
                value={filters.status || ''}
                onChange={(e) => setFilters(prev => ({ 
                  ...prev, 
                  status: e.target.value as ComponentStatus || undefined 
                }))}
              >
                <option value="">All</option>
                {COMPONENT_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Priority</label>
              <div className="checkbox-group">
                {PRIORITY_OPTIONS.map(priority => (
                  <div key={priority} className="checkbox-item">
                    <input 
                      type="checkbox"
                      checked={(filters.priority || []).includes(priority)}
                      onChange={() => handlePriorityFilter(priority)}
                    />
                    <span>{priority}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Search</label>
              <input 
                type="text"
                className="form-input"
                value={filters.search || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value || undefined }))}
                placeholder="Search components..."
              />
            </div>
          </div>
        )}
      </div>

      <DataTable 
        data={components}
        columns={columns}
        loading={loading}
        emptyMessage="No components found."
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Component</h2>
              <button 
                className="button button-secondary"
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Project *</label>
                  <select 
                    className="form-select"
                    required
                    value={createForm.project_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, project_id: e.target.value }))}
                  >
                    <option value="">Select Project</option>
                    {projects.map(project => (
                      <option key={project.id} value={project.id}>{project.name}</option>
                    ))}
                  </select>
                </div>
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
                  <label className="form-label">Description</label>
                  <textarea 
                    className="form-textarea"
                    value={createForm.description}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">PHP Path *</label>
                  <input 
                    type="text"
                    className="form-input"
                    required
                    value={createForm.php_path}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, php_path: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Jakarta Path *</label>
                  <input 
                    type="text"
                    className="form-input"
                    required
                    value={createForm.jakarta_path}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, jakarta_path: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Type *</label>
                  <select 
                    className="form-select"
                    required
                    value={createForm.component_type}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, component_type: e.target.value as any }))}
                  >
                    {COMPONENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority *</label>
                  <select 
                    className="form-select"
                    required
                    value={createForm.priority}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, priority: e.target.value as Priority }))}
                  >
                    {PRIORITY_OPTIONS.map(priority => (
                      <option key={priority} value={priority}>{priority}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input 
                    type="number"
                    className="form-input"
                    min="0"
                    value={createForm.estimated_hours}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, estimated_hours: Number(e.target.value) }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button"
                  className="button button-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="button button-primary">
                  Create Component
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && selectedComponent && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button 
                className="button button-secondary"
                onClick={() => setShowEditModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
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
                  <label className="form-label">Jakarta Path</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={editForm.jakarta_path || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, jakarta_path: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select 
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as ComponentStatus }))}
                  >
                    {COMPONENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select 
                    className="form-select"
                    value={editForm.priority || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, priority: e.target.value as Priority }))}
                  >
                    {PRIORITY_OPTIONS.map(priority => (
                      <option key={priority} value={priority}>{priority}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input 
                    type="number"
                    className="form-input"
                    min="0"
                    value={editForm.estimated_hours || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, estimated_hours: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Actual Hours</label>
                  <input 
                    type="number"
                    className="form-input"
                    min="0"
                    value={editForm.actual_hours || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, actual_hours: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea 
                    className="form-textarea"
                    value={editForm.notes || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, notes: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button"
                  className="button button-secondary"
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="button button-primary">
                  Update Component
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