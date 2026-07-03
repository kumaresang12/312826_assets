import { useState, useEffect } from 'react'
import { get_components, get_migration_projects, get_migration_phases, create_component, update_component, delete_component } from '../api-client'
import DataTable from '../components/DataTable'
import type { ComponentResponse, ComponentRequest, ComponentListParams, MigrationProjectResponse, MigrationPhaseResponse } from '../types'
import { COMPONENT_STATUS_OPTIONS, COMPONENT_TYPE_OPTIONS, COMPLEXITY_OPTIONS } from '../types'

export default function ComponentsPage() {
  const [components, setComponents] = useState<ComponentResponse[]>([])
  const [projects, setProjects] = useState<MigrationProjectResponse[]>([])
  const [phases, setPhases] = useState<MigrationPhaseResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingComponent, setEditingComponent] = useState<ComponentResponse | null>(null)
  const [creating, setCreating] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    filters: true,
    advanced: false
  })
  const [filters, setFilters] = useState<ComponentListParams>({})
  const [form, setForm] = useState<ComponentRequest>({
    project_id: '',
    name: '',
    component_type: 'component',
    complexity: 'low',
    status: 'not_started'
  })

  useEffect(() => {
    loadProjects()
    loadComponents()
  }, [])

  useEffect(() => {
    loadComponents()
  }, [filters])

  useEffect(() => {
    if (filters.project_id) {
      loadPhases(filters.project_id)
    } else {
      setPhases([])
    }
  }, [filters.project_id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadProjects = async () => {
    try {
      const data = await get_migration_projects()
      setProjects(data.items)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const loadPhases = async (projectId: string) => {
    try {
      const data = await get_migration_phases({ project_id: projectId })
      setPhases(data)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const loadComponents = async () => {
    try {
      setLoading(true)
      const data = await get_components(filters)
      setComponents(data.items)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateComponent = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreating(true)
    try {
      const newComponent = await create_component(form)
      setComponents([...components, newComponent])
      setShowCreateModal(false)
      setForm({
        project_id: '',
        name: '',
        component_type: 'component',
        complexity: 'low',
        status: 'not_started'
      })
      setToast('Component created successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setCreating(false)
    }
  }

  const handleEditComponent = (component: ComponentResponse) => {
    setEditingComponent(component)
    setForm({
      project_id: component.project_id,
      phase_id: component.phase_id,
      name: component.name,
      component_type: component.component_type,
      complexity: component.complexity,
      status: component.status,
      angular_path: component.angular_path,
      react_path: component.react_path,
      estimated_hours: component.estimated_hours,
      actual_hours: component.actual_hours,
      notes: component.notes,
      assigned_developer: component.assigned_developer
    })
    setShowEditModal(true)
  }

  const handleUpdateComponent = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingComponent) return
    setUpdating(true)
    try {
      const updatedComponent = await update_component(editingComponent.id, form)
      setComponents(components.map(c => c.id === editingComponent.id ? updatedComponent : c))
      setShowEditModal(false)
      setEditingComponent(null)
      setToast('Component updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setUpdating(false)
    }
  }

  const handleDeleteComponent = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this component?')) return
    setDeleting(id)
    try {
      await delete_component(id)
      setComponents(components.filter(c => c.id !== id))
      setToast('Component deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setDeleting(null)
    }
  }

  const handleStatusChange = (status: string, checked: boolean) => {
    const currentStatuses = filters.status || []
    if (checked) {
      setFilters({...filters, status: [...currentStatuses, status]})
    } else {
      setFilters({...filters, status: currentStatuses.filter(s => s !== status)})
    }
  }

  const handleComplexityChange = (complexity: string, checked: boolean) => {
    const currentComplexities = filters.complexity || []
    if (checked) {
      setFilters({...filters, complexity: [...currentComplexities, complexity]})
    } else {
      setFilters({...filters, complexity: currentComplexities.filter(c => c !== complexity)})
    }
  }

  const getAvatar = (name?: string) => {
    if (!name) return '?'
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  }

  const columns = [
    {
      key: 'name' as keyof ComponentResponse,
      header: 'Name'
    },
    {
      key: 'component_type' as keyof ComponentResponse,
      header: 'Type',
      render: (value: any) => (
        <span className="status-pill" style={{ background: 'var(--gray-100)', color: 'var(--gray-700)' }}>
          {value}
        </span>
      )
    },
    {
      key: 'complexity' as keyof ComponentResponse,
      header: 'Complexity',
      render: (value: any) => (
        <span className={`status-pill complexity-${value}`}>
          {value}
        </span>
      )
    },
    {
      key: 'status' as keyof ComponentResponse,
      header: 'Status',
      render: (value: any) => (
        <span className={`status-pill status-${value}`}>
          {value}
        </span>
      )
    },
    {
      key: 'assigned_developer' as keyof ComponentResponse,
      header: 'Assigned Developer',
      render: (value: any) => value ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div className="avatar">{getAvatar(value)}</div>
          <span>{value}</span>
        </div>
      ) : '-'
    },
    {
      key: 'estimated_hours' as keyof ComponentResponse,
      header: 'Est. Hours'
    },
    {
      key: 'actual_hours' as keyof ComponentResponse,
      header: 'Actual Hours'
    },
    {
      key: 'id' as keyof ComponentResponse,
      header: 'Actions',
      render: (value: any, row: ComponentResponse) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-sm btn-secondary"
            onClick={() => handleEditComponent(row)}
          >
            Edit
          </button>
          <button 
            className="btn btn-sm btn-danger"
            onClick={() => handleDeleteComponent(row.id)}
            disabled={deleting === row.id}
          >
            {deleting === row.id ? <div className="loading"></div> : 'Delete'}
          </button>
        </div>
      )
    }
  ]

  if (loading) {
    return <div className="loading"></div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <p className="page-subtitle">Track Angular components in your migration projects</p>
      </div>

      <div className="filters">
        <div className="collapsible-section">
          <div 
            className="collapsible-header"
            onClick={() => setOpenSections({...openSections, filters: !openSections.filters})}
          >
            <span>Basic Filters</span>
            <span>{openSections.filters ? '▼' : '▶'}</span>
          </div>
          {openSections.filters && (
            <div className="collapsible-content">
              <div className="filters-row">
                <div className="filter-group">
                  <label className="filter-label">Project</label>
                  <select 
                    className="form-select"
                    value={filters.project_id || ''}
                    onChange={e => setFilters({...filters, project_id: e.target.value || undefined})}
                  >
                    <option value="">All Projects</option>
                    {projects.map(project => (
                      <option key={project.id} value={project.id}>{project.name}</option>
                    ))}
                  </select>
                </div>
                <div className="filter-group">
                  <label className="filter-label">Status</label>
                  <div className="checkbox-group">
                    {COMPONENT_STATUS_OPTIONS.map(status => (
                      <div key={status} className="checkbox-item">
                        <input
                          type="checkbox"
                          checked={(filters.status || []).includes(status)}
                          onChange={e => handleStatusChange(status, e.target.checked)}
                        />
                        <span>{status}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <button 
                  className="btn btn-primary"
                  onClick={() => setShowCreateModal(true)}
                >
                  + Add Component
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="collapsible-section">
          <div 
            className="collapsible-header"
            onClick={() => setOpenSections({...openSections, advanced: !openSections.advanced})}
          >
            <span>Advanced Filters</span>
            <span>{openSections.advanced ? '▼' : '▶'}</span>
          </div>
          {openSections.advanced && (
            <div className="collapsible-content">
              <div className="filters-row">
                <div className="filter-group">
                  <label className="filter-label">Phase</label>
                  <select 
                    className="form-select"
                    value={filters.phase_id || ''}
                    onChange={e => setFilters({...filters, phase_id: e.target.value || undefined})}
                  >
                    <option value="">All Phases</option>
                    {phases.map(phase => (
                      <option key={phase.id} value={phase.id}>{phase.name}</option>
                    ))}
                  </select>
                </div>
                <div className="filter-group">
                  <label className="filter-label">Complexity</label>
                  <div className="checkbox-group">
                    {COMPLEXITY_OPTIONS.map(complexity => (
                      <div key={complexity} className="checkbox-item">
                        <input
                          type="checkbox"
                          checked={(filters.complexity || []).includes(complexity)}
                          onChange={e => handleComplexityChange(complexity, e.target.checked)}
                        />
                        <span>{complexity}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {error ? (
        <div style={{ color: 'var(--error-color)', padding: '1rem' }}>
          Error: {error}
        </div>
      ) : (
        <DataTable data={components} columns={columns} />
      )}

      {(showCreateModal || showEditModal) && (
        <div className="modal-overlay" onClick={() => {
          setShowCreateModal(false)
          setShowEditModal(false)
        }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {showCreateModal ? 'Create Component' : 'Edit Component'}
              </h2>
              <button 
                className="modal-close" 
                onClick={() => {
                  setShowCreateModal(false)
                  setShowEditModal(false)
                }}
              >
                ×
              </button>
            </div>
            <form onSubmit={showCreateModal ? handleCreateComponent : handleUpdateComponent}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name}
                    onChange={e => setForm({...form, name: e.target.value})}
                    required
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Project</label>
                    <select
                      className="form-select"
                      value={form.project_id}
                      onChange={e => setForm({...form, project_id: e.target.value})}
                      required
                    >
                      <option value="">Select Project</option>
                      {projects.map(project => (
                        <option key={project.id} value={project.id}>{project.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phase</label>
                    <select
                      className="form-select"
                      value={form.phase_id || ''}
                      onChange={e => setForm({...form, phase_id: e.target.value || null})}
                    >
                      <option value="">No Phase</option>
                      {phases.map(phase => (
                        <option key={phase.id} value={phase.id}>{phase.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Type</label>
                    <select
                      className="form-select"
                      value={form.component_type}
                      onChange={e => setForm({...form, component_type: e.target.value as any})}
                      required
                    >
                      {COMPONENT_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Complexity</label>
                    <select
                      className="form-select"
                      value={form.complexity}
                      onChange={e => setForm({...form, complexity: e.target.value as any})}
                      required
                    >
                      {COMPLEXITY_OPTIONS.map(complexity => (
                        <option key={complexity} value={complexity}>{complexity}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Angular Path</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.angular_path || ''}
                      onChange={e => setForm({...form, angular_path: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">React Path</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.react_path || ''}
                      onChange={e => setForm({...form, react_path: e.target.value})}
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Estimated Hours</label>
                    <input
                      type="number"
                      className="form-input"
                      min="0"
                      value={form.estimated_hours || ''}
                      onChange={e => setForm({...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Actual Hours</label>
                    <input
                      type="number"
                      className="form-input"
                      min="0"
                      value={form.actual_hours || ''}
                      onChange={e => setForm({...form, actual_hours: e.target.value ? Number(e.target.value) : undefined})}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned Developer</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.assigned_developer || ''}
                    onChange={e => setForm({...form, assigned_developer: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={form.notes || ''}
                    onChange={e => setForm({...form, notes: e.target.value})}
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => {
                  setShowCreateModal(false)
                  setShowEditModal(false)
                }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={creating || updating}>
                  {(creating || updating) ? <div className="loading"></div> : 
                   showCreateModal ? 'Create Component' : 'Update Component'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}