import { useState, useEffect } from 'react'
import DataTable from '../components/DataTable'
import { get_projects, create_project, update_project, delete_project, get_users } from '../api-client'
import { PROJECT_STATUS_OPTIONS, PROJECT_PRIORITY_OPTIONS } from '../types'
import type { ProjectResponse, ProjectRequest, ProjectListParams, UserResponse } from '../types'
import type { Column } from '../components/DataTable'

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectResponse[]>([])
  const [users, setUsers] = useState<UserResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<ProjectListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingProject, setEditingProject] = useState<ProjectResponse | null>(null)
  const [form, setForm] = useState<ProjectRequest>({
    name: '',
    description: '',
    owner_id: '',
    status: 'planning',
    priority: 'medium',
    start_date: null,
    end_date: null
  })
  const [toast, setToast] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setActionLoading('submit')

    try {
      if (editingProject) {
        const updated = await update_project(editingProject.id, form)
        setToast('Project updated successfully')
        setProjects(projects.map(p => p.id === editingProject.id ? updated : p))
      } else {
        const newProject = await create_project(form)
        setToast('Project created successfully')
        setProjects([...projects, newProject])
      }
      setShowModal(false)
      setEditingProject(null)
      setForm({
        name: '',
        description: '',
        owner_id: '',
        status: 'planning',
        priority: 'medium',
        start_date: null,
        end_date: null
      })
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const handleEdit = (project: ProjectResponse) => {
    setEditingProject(project)
    setForm({
      name: project.name,
      description: project.description ?? '',
      owner_id: project.owner_id,
      status: project.status,
      priority: project.priority,
      start_date: project.start_date,
      end_date: project.end_date
    })
    setShowModal(true)
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this project?')) return
    
    setActionLoading(id)
    try {
      await delete_project(id)
      setProjects(projects.filter(p => p.id !== id))
      setToast('Project deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const handleStatusUpdate = async (project: ProjectResponse, newStatus: string) => {
    setActionLoading(project.id)
    
    try {
      const updated = await update_project(project.id, { 
        name: project.name,
        description: project.description ?? '',
        owner_id: project.owner_id,
        status: newStatus as any,
        priority: project.priority,
        start_date: project.start_date,
        end_date: project.end_date
      })
      setProjects(projects.map(p => p.id === project.id ? updated : p))
      setToast('Project status updated')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const handlePriorityUpdate = async (project: ProjectResponse, newPriority: string) => {
    setActionLoading(project.id)
    
    try {
      const updated = await update_project(project.id, {
        name: project.name,
        description: project.description ?? '',
        owner_id: project.owner_id,
        status: project.status,
        priority: newPriority as any,
        start_date: project.start_date,
        end_date: project.end_date
      })
      setProjects(projects.map(p => p.id === project.id ? updated : p))
      setToast('Project priority updated')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const columns: Column<ProjectResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'owner_name', header: 'Owner' },
    {
      key: 'status',
      header: 'Status',
      render: (status: ProjectResponse[keyof ProjectResponse], project: ProjectResponse) => (
        <select
          className={`badge badge-${status}`}
          value={String(status)}
          onChange={(e) => handleStatusUpdate(project, e.target.value)}
          disabled={actionLoading === project.id}
          style={{ border: 'none', background: 'transparent' }}
        >
          {PROJECT_STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      )
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (priority: ProjectResponse[keyof ProjectResponse], project: ProjectResponse) => (
        <select
          className={`badge badge-${priority}`}
          value={String(priority)}
          onChange={(e) => handlePriorityUpdate(project, e.target.value)}
          disabled={actionLoading === project.id}
          style={{ border: 'none', background: 'transparent' }}
        >
          {PROJECT_PRIORITY_OPTIONS.map(p => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      )
    },
    { key: 'task_count', header: 'Tasks' },
    {
      key: 'created_at',
      header: 'Created',
      render: (date: ProjectResponse[keyof ProjectResponse]) => new Date(String(date)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_: ProjectResponse[keyof ProjectResponse], project: ProjectResponse) => (
        <div className="actions">
          <button
            className="action-btn"
            onClick={() => handleEdit(project)}
            disabled={actionLoading === project.id}
          >
            ✏️
          </button>
          <button
            className="action-btn"
            onClick={() => handleDelete(project.id)}
            disabled={actionLoading === project.id}
          >
            🗑️
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          + Add Project
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search projects..."
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-input"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
          >
            <option value="">All Statuses</option>
            {PROJECT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select
            className="filter-input"
            value={filters.priority || ''}
            onChange={(e) => setFilters({ ...filters, priority: e.target.value as any })}
          >
            <option value="">All Priorities</option>
            {PROJECT_PRIORITY_OPTIONS.map(priority => (
              <option key={priority} value={priority}>{priority}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Owner</label>
          <select
            className="filter-input"
            value={filters.owner_id || ''}
            onChange={(e) => setFilters({ ...filters, owner_id: e.target.value })}
          >
            <option value="">All Owners</option>
            {users.map(user => (
              <option key={user.id} value={user.id}>{user.name}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable data={projects} columns={columns} loading={loading} error={error} />

      {showModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">{editingProject ? 'Edit Project' : 'Create Project'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-input form-textarea"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Owner *</label>
                <select
                  className="form-input"
                  value={form.owner_id}
                  onChange={(e) => setForm({ ...form, owner_id: e.target.value })}
                  required
                >
                  <option value="">Select Owner</option>
                  {users.map(user => (
                    <option key={user.id} value={user.id}>{user.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status *</label>
                <select
                  className="form-input"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                  required
                >
                  {PROJECT_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority *</label>
                <select
                  className="form-input"
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value as any })}
                  required
                >
                  {PROJECT_PRIORITY_OPTIONS.map(priority => (
                    <option key={priority} value={priority}>{priority}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.start_date || ''}
                  onChange={(e) => setForm({ ...form, start_date: e.target.value || null })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">End Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.end_date || ''}
                  onChange={(e) => setForm({ ...form, end_date: e.target.value || null })}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={actionLoading === 'submit'}>
                  {actionLoading === 'submit' ? 'Saving...' : (editingProject ? 'Update' : 'Create')}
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