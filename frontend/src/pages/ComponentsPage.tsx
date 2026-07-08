import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { Component, Project, CreateComponentRequest, UpdateComponentRequest, ComponentListParams, COMPONENT_TYPE_OPTIONS, COMPONENT_STATUS_OPTIONS, COMPLEXITY_OPTIONS } from '../types'
import { get_components, create_component, update_component, delete_component, get_projects } from '../api-client'

export default function ComponentsPage() {
  const [components, setComponents] = useState<Component[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingComponent, setEditingComponent] = useState<Component | null>(null)
  const [filters, setFilters] = useState<ComponentListParams>({})
  const [createForm, setCreateForm] = useState<CreateComponentRequest>({
    project_id: '',
    name: '',
    component_type: 'component',
    complexity: 'medium'
  })
  const [editForm, setEditForm] = useState<UpdateComponentRequest>({})
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null)

  useEffect(() => {
    loadProjects()
    loadComponents()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadProjects = async () => {
    try {
      const data = await get_projects()
      setProjects(data)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const loadComponents = async () => {
    try {
      setLoading(true)
      const data = await get_components(filters)
      setComponents(data)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newComponent = await create_component(createForm)
      setComponents([...components, newComponent])
      setShowCreateModal(false)
      setCreateForm({
        project_id: '',
        name: '',
        component_type: 'component',
        complexity: 'medium'
      })
      setToast('Component created successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingComponent) return
    try {
      const updated = await update_component(editingComponent.id, editForm)
      setComponents(components.map(c => c.id === updated.id ? updated : c))
      setEditingComponent(null)
      setEditForm({})
      setToast('Component updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this component?')) return
    try {
      await delete_component(id)
      setComponents(components.filter(c => c.id !== id))
      setToast('Component deleted successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleStatusUpdate = async (id: string, status: string) => {
    try {
      const updated = await update_component(id, { status: status as any })
      setComponents(components.map(c => c.id === updated.id ? updated : c))
      setActiveDropdown(null)
      setToast('Component status updated')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const openEditModal = (component: Component) => {
    setEditingComponent(component)
    setEditForm({
      name: component.name,
      status: component.status,
      complexity: component.complexity,
      angular_path: component.angular_path,
      react_path: component.react_path,
      estimated_hours: component.estimated_hours,
      actual_hours: component.actual_hours,
      notes: component.notes
    })
  }

  const getProjectName = (projectId: string) => {
    const project = projects.find(p => p.id === projectId)
    return project ? project.name : 'Unknown Project'
  }

  const handleComponentTypeFilter = (type: string, checked: boolean) => {
    const current = filters.component_type || []
    let updated: string[]
    if (checked) {
      updated = [...current, type]
    } else {
      updated = current.filter(t => t !== type)
    }
    setFilters({ ...filters, component_type: updated.length ? updated as any : undefined })
  }

  const columns: Column<Component>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'project_id',
      header: 'Project',
      render: (_, component) => getProjectName(component.project_id)
    },
    {
      key: 'component_type',
      header: 'Type',
      render: (value) => String(value).replace('_', ' ')
    },
    {
      key: 'status',
      header: 'Status',
      render: (_, component) => (
        <div className="dropdown">
          <button
            className={`status-pill status-${component.status}`}
            onClick={() => setActiveDropdown(activeDropdown === component.id ? null : component.id)}
          >
            {component.status.replace('_', ' ')}
          </button>
          {activeDropdown === component.id && (
            <div className="dropdown-menu">
              {COMPONENT_STATUS_OPTIONS.map(status => (
                <button
                  key={status}
                  className="dropdown-item"
                  onClick={() => handleStatusUpdate(component.id, status)}
                >
                  {status.replace('_', ' ')}
                </button>
              ))}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'complexity',
      header: 'Complexity',
      render: (value) => (
        <span className={`status-pill complexity-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'estimated_hours',
      header: 'Est. Hours',
      render: (value) => value || 'Not set'
    },
    {
      key: 'actual_hours',
      header: 'Actual Hours',
      render: (value) => value || 'Not set'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, component) => (
        <div className="table-actions">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(component)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(component.id)}>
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
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Project</label>
          <select
            className="filter-select"
            value={filters.project_id || ''}
            onChange={(e) => setFilters({ ...filters, project_id: e.target.value || undefined })}
          >
            <option value="">All projects</option>
            {projects.map(project => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
          >
            <option value="">All statuses</option>
            {COMPONENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>
                {status.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Component Types</label>
          <div className="checkbox-group">
            {COMPONENT_TYPE_OPTIONS.map(type => (
              <div key={type} className="checkbox-item">
                <input
                  type="checkbox"
                  className="checkbox-input"
                  id={`type-${type}`}
                  checked={filters.component_type?.includes(type) || false}
                  onChange={(e) => handleComponentTypeFilter(type, e.target.checked)}
                />
                <label htmlFor={`type-${type}`} className="checkbox-label">
                  {type}
                </label>
              </div>
            ))}
          </div>
        </div>
        <div className="filter-group">
          <label className="filter-label">Complexity</label>
          <select
            className="filter-select"
            value={filters.complexity || ''}
            onChange={(e) => setFilters({ ...filters, complexity: e.target.value as any || undefined })}
          >
            <option value="">All complexities</option>
            {COMPLEXITY_OPTIONS.map(complexity => (
              <option key={complexity} value={complexity}>
                {complexity}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="actions-bar">
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Component
        </button>
        <button className="btn btn-secondary" onClick={loadComponents}>
          Refresh
        </button>
      </div>

      <DataTable
        data={components}
        columns={columns}
        loading={loading}
        emptyMessage="No components found."
      />

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Create Component</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Project *</label>
                  <select
                    className="form-select"
                    value={createForm.project_id}
                    onChange={(e) => setCreateForm({ ...createForm, project_id: e.target.value })}
                    required
                  >
                    <option value="">Select project</option>
                    {projects.map(project => (
                      <option key={project.id} value={project.id}>
                        {project.name}
                      </option>
                    ))}
                  </select>
                </div>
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
                  <label className="form-label">Component Type *</label>
                  <select
                    className="form-select"
                    value={createForm.component_type}
                    onChange={(e) => setCreateForm({ ...createForm, component_type: e.target.value as any })}
                    required
                  >
                    {COMPONENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Complexity *</label>
                  <select
                    className="form-select"
                    value={createForm.complexity}
                    onChange={(e) => setCreateForm({ ...createForm, complexity: e.target.value as any })}
                    required
                  >
                    {COMPLEXITY_OPTIONS.map(complexity => (
                      <option key={complexity} value={complexity}>{complexity}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Angular Path</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.angular_path || ''}
                    onChange={(e) => setCreateForm({ ...createForm, angular_path: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input
                    type="number"
                    className="form-input"
                    value={createForm.estimated_hours || ''}
                    onChange={(e) => setCreateForm({ ...createForm, estimated_hours: e.target.value ? Number(e.target.value) : null })}
                    min="0"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.notes || ''}
                    onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingComponent && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Component</h3>
              <button className="modal-close" onClick={() => setEditingComponent(null)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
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
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                  >
                    <option value="">Select status</option>
                    {COMPONENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>
                        {status.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Complexity</label>
                  <select
                    className="form-select"
                    value={editForm.complexity || ''}
                    onChange={(e) => setEditForm({ ...editForm, complexity: e.target.value as any })}
                  >
                    <option value="">Select complexity</option>
                    {COMPLEXITY_OPTIONS.map(complexity => (
                      <option key={complexity} value={complexity}>{complexity}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Angular Path</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.angular_path || ''}
                    onChange={(e) => setEditForm({ ...editForm, angular_path: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">React Path</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.react_path || ''}
                    onChange={(e) => setEditForm({ ...editForm, react_path: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input
                    type="number"
                    className="form-input"
                    value={editForm.estimated_hours || ''}
                    onChange={(e) => setEditForm({ ...editForm, estimated_hours: e.target.value ? Number(e.target.value) : null })}
                    min="0"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Actual Hours</label>
                  <input
                    type="number"
                    className="form-input"
                    value={editForm.actual_hours || ''}
                    onChange={(e) => setEditForm({ ...editForm, actual_hours: e.target.value ? Number(e.target.value) : null })}
                    min="0"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.notes || ''}
                    onChange={(e) => setEditForm({ ...editForm, notes: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingComponent(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Update</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('error') ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}