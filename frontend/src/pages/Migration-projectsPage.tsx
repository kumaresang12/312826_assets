import { useState, useEffect } from 'react'
import { get_migration_projects, create_migration_project, update_migration_project, delete_migration_project } from '../api-client'
import DataTable from '../components/DataTable'
import type { MigrationProjectResponse, MigrationProjectRequest, MigrationProjectListParams } from '../types'
import { PROJECT_STATUS_OPTIONS } from '../types'

export default function MigrationProjectsPage() {
  const [projects, setProjects] = useState<MigrationProjectResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingProject, setEditingProject] = useState<MigrationProjectResponse | null>(null)
  const [creating, setCreating] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<MigrationProjectListParams>({})
  const [form, setForm] = useState<MigrationProjectRequest>({
    name: '',
    description: '',
    target_completion_date: '',
    status: 'planning'
  })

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
      const data = await get_migration_projects(filters)
      setProjects(data.items)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreating(true)
    try {
      const newProject = await create_migration_project(form)
      setProjects([...projects, newProject])
      setShowCreateModal(false)
      setForm({ name: '', description: '', target_completion_date: '', status: 'planning' })
      setToast('Project created successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setCreating(false)
    }
  }

  const handleEditProject = (project: MigrationProjectResponse) => {
    setEditingProject(project)
    setForm({
      name: project.name,
      description: project.description,
      target_completion_date: project.target_completion_date,
      status: project.status,
      budget: project.budget,
      team_size: project.team_size
    })
    setShowEditModal(true)
  }

  const handleUpdateProject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingProject) return
    setUpdating(true)
    try {
      const updatedProject = await update_migration_project(editingProject.id, form)
      setProjects(projects.map(p => p.id === editingProject.id ? updatedProject : p))
      setShowEditModal(false)
      setEditingProject(null)
      setToast('Project updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setUpdating(false)
    }
  }

  const handleDeleteProject = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this project?')) return
    setDeleting(id)
    try {
      await delete_migration_project(id)
      setProjects(projects.filter(p => p.id !== id))
      setToast('Project deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setDeleting(null)
    }
  }

  const getProgressColor = (progress: number) => {
    if (progress <= 30) return 'progress-low'
    if (progress <= 70) return 'progress-medium'
    return 'progress-high'
  }

  const columns = [
    {
      key: 'name' as keyof MigrationProjectResponse,
      header: 'Name'
    },
    {
      key: 'status' as keyof MigrationProjectResponse,
      header: 'Status',
      render: (value: any) => (
        <span className={`status-pill status-${value}`}>
          {value}
        </span>
      )
    },
    {
      key: 'target_completion_date' as keyof MigrationProjectResponse,
      header: 'Target Date',
      render: (value: any) => new Date(value).toLocaleDateString()
    },
    {
      key: 'progress_percentage' as keyof MigrationProjectResponse,
      header: 'Progress',
      render: (value: any) => (
        <div>
          <div className="progress-bar">
            <div 
              className={`progress-fill ${getProgressColor(value)}`}
              style={{ width: `${value}%` }}
            ></div>
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--gray-600)' }}>{value}%</span>
        </div>
      )
    },
    {
      key: 'team_size' as keyof MigrationProjectResponse,
      header: 'Team Size'
    },
    {
      key: 'created_at' as keyof MigrationProjectResponse,
      header: 'Created',
      render: (value: any) => new Date(value).toLocaleDateString()
    },
    {
      key: 'id' as keyof MigrationProjectResponse,
      header: 'Actions',
      render: (value: any, row: MigrationProjectResponse) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-sm btn-secondary"
            onClick={() => handleEditProject(row)}
          >
            Edit
          </button>
          <button 
            className="btn btn-sm btn-danger"
            onClick={() => handleDeleteProject(row.id)}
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
        <h1 className="page-title">Migration Projects</h1>
        <p className="page-subtitle">Manage your Angular to React migration projects</p>
      </div>

      <div className="filters">
        <div className="filters-row">
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select 
              className="form-select"
              value={filters.status || ''}
              onChange={e => setFilters({...filters, status: e.target.value || undefined})}
            >
              <option value="">All</option>
              {PROJECT_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + Add Project
          </button>
        </div>
      </div>

      {error ? (
        <div style={{ color: 'var(--error-color)', padding: '1rem' }}>
          Error: {error}
        </div>
      ) : (
        <DataTable data={projects} columns={columns} />
      )}

      {(showCreateModal || showEditModal) && (
        <div className="modal-overlay" onClick={() => {
          setShowCreateModal(false)
          setShowEditModal(false)
        }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {showCreateModal ? 'Create Migration Project' : 'Edit Migration Project'}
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
            <form onSubmit={showCreateModal ? handleCreateProject : handleUpdateProject}>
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
                <div className="form-group">
                  <label className="form-label required">Description</label>
                  <textarea
                    className="form-textarea"
                    value={form.description}
                    onChange={e => setForm({...form, description: e.target.value})}
                    required
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Target Completion Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={form.target_completion_date}
                      onChange={e => setForm({...form, target_completion_date: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={form.status}
                      onChange={e => setForm({...form, status: e.target.value as any})}
                    >
                      {PROJECT_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Budget</label>
                    <input
                      type="number"
                      className="form-input"
                      min="0"
                      step="0.01"
                      value={form.budget || ''}
                      onChange={e => setForm({...form, budget: e.target.value ? Number(e.target.value) : undefined})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Team Size</label>
                    <input
                      type="number"
                      className="form-input"
                      min="1"
                      value={form.team_size || ''}
                      onChange={e => setForm({...form, team_size: e.target.value ? Number(e.target.value) : undefined})}
                    />
                  </div>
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
                   showCreateModal ? 'Create Project' : 'Update Project'}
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