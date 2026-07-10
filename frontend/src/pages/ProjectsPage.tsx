import { useState, useEffect } from 'react'
import { get_projects, create_project, update_project, delete_project, get_users } from '../api-client'
import type { ProjectResponse, ProjectCreateRequest, ProjectUpdateRequest, ProjectListParams, UserResponse } from '../types'
import { PROJECT_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectResponse[]>([])
  const [users, setUsers] = useState<UserResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<ProjectListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingProject, setEditingProject] = useState<ProjectResponse | null>(null)
  const [createForm, setCreateForm] = useState<ProjectCreateRequest>({ name: '', owner_id: '', status: 'planning' })
  const [editForm, setEditForm] = useState<ProjectUpdateRequest>({})
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const loadProjects = async (params: ProjectListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_projects(params)
      setProjects(response.data)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadUsers = async () => {
    try {
      const response = await get_users()
      setUsers(response.data)
    } catch (err) {
      console.error('Failed to load users:', err)
    }
  }

  useEffect(() => {
    loadProjects(filters)
  }, [filters])

  useEffect(() => {
    loadUsers()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!createForm.name || !createForm.owner_id) return

    setSubmitting(true)
    try {
      const newProject = await create_project(createForm)
      setProjects(prev => [newProject, ...prev])
      setShowCreateModal(false)
      setCreateForm({ name: '', owner_id: '', status: 'planning' })
      setToast('Project created successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingProject) return

    setSubmitting(true)
    try {
      const updatedProject = await update_project(editingProject.id, editForm)
      setProjects(prev => prev.map(p => p.id === updatedProject.id ? updatedProject : p))
      setShowEditModal(false)
      setEditingProject(null)
      setEditForm({})
      setToast('Project updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this project?')) return

    try {
      await delete_project(id)
      setProjects(prev => prev.filter(p => p.id !== id))
      setToast('Project deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleStatusChange = async (project: ProjectResponse, newStatus: string) => {
    try {
      const updatedProject = await update_project(project.id, { status: newStatus as any })
      setProjects(prev => prev.map(p => p.id === updatedProject.id ? updatedProject : p))
      setToast('Status updated successfully')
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
      due_date: project.due_date,
      budget: project.budget
    })
    setShowEditModal(true)
  }

  const columns: Column<ProjectResponse>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (_, project) => (
        <div>
          <div className="font-medium">{project.name}</div>
          {project.description && (
            <div className="text-sm text-gray-500 mt-1">{project.description}</div>
          )}
        </div>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (_, project) => (
        <select
          value={project.status}
          onChange={(e) => handleStatusChange(project, e.target.value)}
          className={`status-pill status-${project.status} border-0`}
        >
          {PROJECT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status.replace('_', ' ')}</option>
          ))}
        </select>
      )
    },
    {
      key: 'owner',
      header: 'Owner',
      render: (_, project) => (
        <div className="flex items-center gap-2">
          <div className="avatar">
            {project.owner.avatar_url ? (
              <img src={project.owner.avatar_url} alt="" />
            ) : (
              `${project.owner.first_name[0]}${project.owner.last_name[0]}`
            )}
          </div>
          <div>
            <div>{project.owner.first_name} {project.owner.last_name}</div>
            <div className="text-sm text-gray-500">{project.owner.email}</div>
          </div>
        </div>
      )
    },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (value) => value ? new Date(value as string).toLocaleDateString() : '—'
    },
    {
      key: 'progress_percentage',
      header: 'Progress',
      render: (value, project) => (
        <div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${value}%` }} />
          </div>
          <div className="text-sm text-gray-600 mt-1">
            {project.completed_tasks}/{project.task_count} tasks ({value}%)
          </div>
        </div>
      )
    },
    {
      key: 'task_count',
      header: 'Tasks',
      render: (value) => String(value || 0)
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(value as string).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, project) => (
        <div className="actions">
          <button
            onClick={() => openEditModal(project)}
            className="btn btn-sm btn-secondary"
          >
            Edit
          </button>
          <button
            onClick={() => handleDelete(project.id)}
            className="btn btn-sm btn-danger"
          >
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <p className="page-subtitle">Manage and track your projects</p>
      </div>

      <div className="page-body">
        <div className="card">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                className="input"
                placeholder="Search projects..."
                value={filters.search || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
              />
            </div>

            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="select"
                value={filters.status || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any }))}
              >
                <option value="">All Statuses</option>
                {PROJECT_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status.replace('_', ' ')}</option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Owner</label>
              <select
                className="select"
                value={filters.owner_id || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, owner_id: e.target.value || undefined }))}
              >
                <option value="">All Owners</option>
                {users.map(user => (
                  <option key={user.id} value={user.id}>
                    {user.first_name} {user.last_name}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ marginLeft: 'auto' }}>
              <button
                onClick={() => setShowCreateModal(true)}
                className="btn btn-primary"
              >
                + Add Project
              </button>
            </div>
          </div>

          <DataTable
            data={projects}
            columns={columns}
            loading={loading}
            error={error}
            emptyMessage="No projects found"
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Create Project</h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="modal-close"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                    required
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
                  <label className="form-label">Owner *</label>
                  <select
                    className="form-select"
                    value={createForm.owner_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, owner_id: e.target.value }))}
                    required
                  >
                    <option value="">Select Owner</option>
                    {users.map(user => (
                      <option key={user.id} value={user.id}>
                        {user.first_name} {user.last_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={createForm.status}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    {PROJECT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.due_date || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, due_date: e.target.value || undefined }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Budget</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    step="0.01"
                    value={createForm.budget || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, budget: Number(e.target.value) }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Creating...' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingProject && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Project</h2>
              <button
                onClick={() => setShowEditModal(false)}
                className="modal-close"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.name || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value || undefined }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value || undefined }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as any || undefined }))}
                  >
                    {PROJECT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.due_date || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, due_date: e.target.value || undefined }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Budget</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    step="0.01"
                    value={editForm.budget || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, budget: Number(e.target.value) }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Updating...' : 'Update Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </>
  )
}