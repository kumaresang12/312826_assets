import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { Project, CreateProjectRequest, UpdateProjectRequest, ProjectListParams, PROJECT_STATUS_OPTIONS, CODEBASE_SIZE_OPTIONS } from '../types'
import { get_projects, create_project, update_project, delete_project } from '../api-client'

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [filters, setFilters] = useState<ProjectListParams>({})
  const [createForm, setCreateForm] = useState<CreateProjectRequest>({
    name: '',
    organization: '',
    codebase_size: 'medium'
  })
  const [editForm, setEditForm] = useState<UpdateProjectRequest>({})
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null)

  useEffect(() => {
    loadProjects()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadProjects = async () => {
    try {
      setLoading(true)
      const data = await get_projects(filters)
      setProjects(data)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newProject = await create_project(createForm)
      setProjects([...projects, newProject])
      setShowCreateModal(false)
      setCreateForm({ name: '', organization: '', codebase_size: 'medium' })
      setToast('Project created successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingProject) return
    try {
      const updated = await update_project(editingProject.id, editForm)
      setProjects(projects.map(p => p.id === updated.id ? updated : p))
      setEditingProject(null)
      setEditForm({})
      setToast('Project updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this project?')) return
    try {
      await delete_project(id)
      setProjects(projects.filter(p => p.id !== id))
      setToast('Project deleted successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleStatusUpdate = async (id: string, status: string) => {
    try {
      const updated = await update_project(id, { status: status as any })
      setProjects(projects.map(p => p.id === updated.id ? updated : p))
      setActiveDropdown(null)
      setToast('Project status updated')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const openEditModal = (project: Project) => {
    setEditingProject(project)
    setEditForm({
      name: project.name,
      description: project.description,
      status: project.status,
      angular_version: project.angular_version,
      react_version: project.react_version,
      target_completion: project.target_completion
    })
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Not set'
    return new Date(dateString).toLocaleDateString()
  }

  const columns: Column<Project>[] = [
    { key: 'name', header: 'Name' },
    { key: 'organization', header: 'Organization' },
    {
      key: 'status',
      header: 'Status',
      render: (_, project) => (
        <div className="dropdown">
          <button
            className={`status-pill status-${project.status}`}
            onClick={() => setActiveDropdown(activeDropdown === project.id ? null : project.id)}
          >
            {project.status.replace('_', ' ')}
          </button>
          {activeDropdown === project.id && (
            <div className="dropdown-menu">
              {PROJECT_STATUS_OPTIONS.map(status => (
                <button
                  key={status}
                  className="dropdown-item"
                  onClick={() => handleStatusUpdate(project.id, status)}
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
      key: 'progress_percentage',
      header: 'Progress',
      render: (value) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div className="progress-bar" style={{ width: '60px' }}>
            <div
              className="progress-fill"
              style={{ width: `${value}%` }}
            />
          </div>
          <span>{value}%</span>
        </div>
      )
    },
    {
      key: 'target_completion',
      header: 'Target Completion',
      render: (value) => formatDate(value as string | null)
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => formatDate(value as string)
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, project) => (
        <div className="table-actions">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(project)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(project.id)}>
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
          >
            <option value="">All statuses</option>
            {PROJECT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>
                {status.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Organization</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Filter by organization"
            value={filters.organization || ''}
            onChange={(e) => setFilters({ ...filters, organization: e.target.value || undefined })}
          />
        </div>
      </div>

      <div className="actions-bar">
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Project
        </button>
        <button className="btn btn-secondary" onClick={loadProjects}>
          Refresh
        </button>
      </div>

      <DataTable
        data={projects}
        columns={columns}
        loading={loading}
        emptyMessage="No projects found."
      />

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Create Project</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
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
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.description || ''}
                    onChange={(e) => setCreateForm({ ...createForm, description: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Organization *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.organization}
                    onChange={(e) => setCreateForm({ ...createForm, organization: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Codebase Size *</label>
                  <select
                    className="form-select"
                    value={createForm.codebase_size}
                    onChange={(e) => setCreateForm({ ...createForm, codebase_size: e.target.value as any })}
                    required
                  >
                    {CODEBASE_SIZE_OPTIONS.map(size => (
                      <option key={size} value={size}>{size}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Angular Version</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.angular_version || ''}
                    onChange={(e) => setCreateForm({ ...createForm, angular_version: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">React Version</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.react_version || ''}
                    onChange={(e) => setCreateForm({ ...createForm, react_version: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Completion</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.target_completion || ''}
                    onChange={(e) => setCreateForm({ ...createForm, target_completion: e.target.value || null })}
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

      {editingProject && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Project</h3>
              <button className="modal-close" onClick={() => setEditingProject(null)}>×</button>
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
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value || null })}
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
                    {PROJECT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>
                        {status.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Angular Version</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.angular_version || ''}
                    onChange={(e) => setEditForm({ ...editForm, angular_version: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">React Version</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.react_version || ''}
                    onChange={(e) => setEditForm({ ...editForm, react_version: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Completion</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.target_completion || ''}
                    onChange={(e) => setEditForm({ ...editForm, target_completion: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingProject(null)}>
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