import React, { useState, useEffect } from 'react'
import { get_projects, create_project, update_project, delete_project, get_users } from '../api-client'
import DataTable from '../components/DataTable'
import type { 
  ProjectResponse, 
  ProjectListParams, 
  CreateProjectInput, 
  UserResponse
} from '../types'
import { PROJECT_STATUS_OPTIONS } from '../types'

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectResponse[]>([])
  const [users, setUsers] = useState<UserResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<ProjectListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingProject, setEditingProject] = useState<ProjectResponse | null>(null)
  const [form, setForm] = useState<CreateProjectInput>({
    name: '',
    description: '',
    status: 'ACTIVE',
    owner_id: '',
    start_date: '',
    end_date: ''
  })
  const [toast, setToast] = useState<string | null>(null)

  const loadData = async (filterParams?: ProjectListParams) => {
    try {
      const response = await get_projects(filterParams || filters)
      setProjects(response.data)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const loadUsers = async () => {
    try {
      const response = await get_users()
      setUsers(response.data)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      await Promise.all([loadData(), loadUsers()])
      setLoading(false)
    }
    load()
  }, [])

  useEffect(() => {
    loadData(filters)
  }, [filters])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newProject = await create_project(form)
      setProjects([...projects, newProject])
      setShowModal(false)
      setForm({ name: '', description: '', status: 'ACTIVE', owner_id: '', start_date: '', end_date: '' })
      setToast('Project created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingProject) return

    try {
      const updatedProject = await update_project(editingProject.id, form)
      setProjects(projects.map(p => p.id === editingProject.id ? updatedProject : p))
      setShowModal(false)
      setEditingProject(null)
      setToast('Project updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this project?')) return

    try {
      await delete_project(id)
      setProjects(projects.filter(p => p.id !== id))
      setToast('Project deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (project: ProjectResponse) => {
    setEditingProject(project)
    setForm({
      name: project.name,
      description: project.description || '',
      status: project.status,
      owner_id: project.owner_id,
      start_date: project.start_date || '',
      end_date: project.end_date || ''
    })
    setShowModal(true)
  }

  const openCreateModal = () => {
    setEditingProject(null)
    setForm({ name: '', description: '', status: 'ACTIVE', owner_id: '', start_date: '', end_date: '' })
    setShowModal(true)
  }

  const columns = [
    { key: 'name' as keyof ProjectResponse, header: 'Name' },
    { 
      key: 'status' as keyof ProjectResponse, 
      header: 'Status',
      render: (value: ProjectResponse[keyof ProjectResponse]) => (
        <span className={`status-pill status-${String(value).toLowerCase()}`}>
          {String(value)}
        </span>
      )
    },
    { 
      key: 'owner' as keyof ProjectResponse, 
      header: 'Owner',
      render: (value: ProjectResponse[keyof ProjectResponse]) => (value as any)?.name || ''
    },
    { key: 'task_count' as keyof ProjectResponse, header: 'Tasks' },
    { key: 'start_date' as keyof ProjectResponse, header: 'Start Date' },
    { key: 'end_date' as keyof ProjectResponse, header: 'End Date' },
    { 
      key: 'created_at' as keyof ProjectResponse, 
      header: 'Created',
      render: (value: ProjectResponse[keyof ProjectResponse]) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id' as keyof ProjectResponse,
      header: 'Actions',
      render: (_: ProjectResponse[keyof ProjectResponse], row: ProjectResponse) => (
        <div className="table-actions">
          <button 
            className="btn btn-icon"
            onClick={() => openEditModal(row)}
            title="Edit"
          >
            ✏️
          </button>
          <button 
            className="btn btn-icon"
            onClick={() => handleDelete(row.id)}
            title="Delete"
          >
            🗑️
          </button>
        </div>
      )
    }
  ]

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  return (
    <div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Name</label>
          <input
            type="text"
            className="filter-input"
            value={filters.name || ''}
            onChange={(e) => setFilters({ ...filters, name: e.target.value })}
            placeholder="Filter by name..."
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
          >
            <option value="">All Statuses</option>
            {PROJECT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Owner</label>
          <select
            className="filter-select"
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

      <div className="actions-bar">
        <h3>Projects</h3>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Project
        </button>
      </div>

      <DataTable
        data={projects}
        columns={columns}
        loading={loading}
        emptyMessage="No projects found"
      />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingProject ? 'Edit Project' : 'Create Project'}
              </h3>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>
                ✕
              </button>
            </div>
            <div className="modal-content">
              <form onSubmit={editingProject ? handleEdit : handleCreate}>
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
                    className="form-textarea"
                    value={form.description || ''}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                  >
                    {PROJECT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Owner *</label>
                  <select
                    className="form-select"
                    value={form.owner_id}
                    onChange={(e) => setForm({ ...form, owner_id: e.target.value })}
                    required
                  >
                    <option value="">Select owner</option>
                    {users.map(user => (
                      <option key={user.id} value={user.id}>{user.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.start_date || ''}
                    onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.end_date || ''}
                    onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                  />
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {editingProject ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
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