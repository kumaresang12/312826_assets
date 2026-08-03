import { useState, useEffect } from 'react'
import { DataTable, Column } from '../components/DataTable'
import { ProjectResponse, ProjectRequest, ProjectListParams, PROJECT_STATUS_OPTIONS, ProjectStatus } from '../types'
import { get_projects, create_project, update_project, delete_project } from '../api-client'

export function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingProject, setEditingProject] = useState<ProjectResponse | null>(null)
  const [filters, setFilters] = useState<ProjectListParams>({})
  const [createForm, setCreateForm] = useState<ProjectRequest>({
    name: '',
    description: '',
    status: 'active',
    due_date: null
  })
  const [editForm, setEditForm] = useState<ProjectRequest | null>(null)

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
      const response = await get_projects(filters)
      setProjects(response.data)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newProject = await create_project(createForm)
      setProjects(prev => [...prev, newProject])
      setShowCreateModal(false)
      setCreateForm({
        name: '',
        description: '',
        status: 'active',
        due_date: null
      })
      setToast('Project created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingProject || !editForm) return
    try {
      const updatedProject = await update_project(editingProject.id, editForm)
      setProjects(prev => prev.map(p => p.id === editingProject.id ? updatedProject : p))
      setShowEditModal(false)
      setEditingProject(null)
      setEditForm(null)
      setToast('Project updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (project: ProjectResponse) => {
    if (!window.confirm(`Are you sure you want to delete "${project.name}"?`)) return
    try {
      await delete_project(project.id)
      setProjects(prev => prev.filter(p => p.id !== project.id))
      setToast('Project deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (project: ProjectResponse) => {
    setEditingProject(project)
    setEditForm({
      name: project.name,
      description: project.description,
      status: project.status,
      due_date: project.due_date
    })
    setShowEditModal(true)
  }

  const getStatusBadge = (status: ProjectStatus) => {
    const classes = {
      active: 'badge badge-green',
      completed: 'badge badge-blue',
      archived: 'badge badge-gray'
    }
    return <span className={classes[status]}>{status}</span>
  }

  const columns: Column<ProjectResponse>[] = [
    { key: 'name', header: 'Name' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => getStatusBadge(value as ProjectStatus)
    },
    { key: 'task_count', header: 'Total Tasks' },
    { key: 'completed_tasks', header: 'Completed' },
    { 
      key: 'due_date', 
      header: 'Due Date',
      render: (value) => value ? new Date(value as string).toLocaleDateString() : '-'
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
        <h1 className="page-title">Projects</h1>
        <button
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + New Project
        </button>
      </div>

      <div className="filters">
        <select
          className="select"
          value={filters.status || ''}
          onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as ProjectStatus || undefined }))}
        >
          <option value="">All Status</option>
          {PROJECT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
        <input
          type="text"
          className="input"
          placeholder="Search projects..."
          value={filters.search || ''}
          onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value || undefined }))}
        />
      </div>

      <DataTable
        data={projects}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No projects found"
      />

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Create Project</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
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
                  <label className="form-label">Description *</label>
                  <textarea
                    className="form-textarea"
                    required
                    value={createForm.description}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status *</label>
                  <select
                    className="form-select"
                    required
                    value={createForm.status}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, status: e.target.value as ProjectStatus }))}
                  >
                    {PROJECT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.due_date || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, due_date: e.target.value || null }))}
                  />
                </div>
              </div>
              <div className="form-actions">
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

      {showEditModal && editForm && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Project</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={editForm.name}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, name: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description *</label>
                  <textarea
                    className="form-textarea"
                    required
                    value={editForm.description}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, description: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status *</label>
                  <select
                    className="form-select"
                    required
                    value={editForm.status}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, status: e.target.value as ProjectStatus } : null)}
                  >
                    {PROJECT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.due_date || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, due_date: e.target.value || null } : null)}
                  />
                </div>
              </div>
              <div className="form-actions">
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
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}