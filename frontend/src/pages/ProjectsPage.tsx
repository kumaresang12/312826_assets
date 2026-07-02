import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { 
  get_projects, 
  create_project, 
  update_project, 
  delete_project 
} from '../api-client'
import type { 
  ProjectResponse, 
  ProjectCreateRequest, 
  ProjectUpdateRequest,
  ProjectListParams,
  ProjectStatus
} from '../types'
import { PROJECT_STATUS_OPTIONS, PHP_FRAMEWORK_OPTIONS } from '../types'

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<ProjectListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedProject, setSelectedProject] = useState<ProjectResponse | null>(null)
  const [createForm, setCreateForm] = useState<ProjectCreateRequest>({
    name: '',
    description: '',
    php_framework: 'laravel',
    target_version: '',
    start_date: null,
    end_date: null
  })
  const [editForm, setEditForm] = useState<ProjectUpdateRequest>({})
  const [toast, setToast] = useState<string | null>(null)
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    filters: true
  })

  useEffect(() => {
    loadData()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadData = async () => {
    setLoading(true)
    try {
      const response = await get_projects(filters)
      setProjects(response.projects)
    } catch (error) {
      setToast((error as Error).message)
    }
    setLoading(false)
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newProject = await create_project(createForm)
      setProjects(prev => [newProject, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        name: '',
        description: '',
        php_framework: 'laravel',
        target_version: '',
        start_date: null,
        end_date: null
      })
      setToast('Project created successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedProject) return
    try {
      const updatedProject = await update_project(selectedProject.id, editForm)
      setProjects(prev => prev.map(p => p.id === updatedProject.id ? updatedProject : p))
      setShowEditModal(false)
      setSelectedProject(null)
      setEditForm({})
      setToast('Project updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleDelete = async (project: ProjectResponse) => {
    if (!window.confirm(`Delete project "${project.name}"?`)) return
    try {
      await delete_project(project.id)
      setProjects(prev => prev.filter(p => p.id !== project.id))
      setToast('Project deleted successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const openEditModal = (project: ProjectResponse) => {
    setSelectedProject(project)
    setEditForm({
      name: project.name,
      description: project.description,
      status: project.status,
      progress_percentage: project.progress_percentage,
      start_date: project.start_date,
      end_date: project.end_date
    })
    setShowEditModal(true)
  }

  const updateStatus = async (project: ProjectResponse, status: ProjectStatus) => {
    try {
      const updatedProject = await update_project(project.id, { status })
      setProjects(prev => prev.map(p => p.id === updatedProject.id ? updatedProject : p))
      setToast('Status updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const getProgressColor = (percentage: number) => {
    if (percentage < 30) return 'progress-low'
    if (percentage < 70) return 'progress-medium'
    return 'progress-high'
  }

  const columns: Column<ProjectResponse>[] = [
    {
      key: 'name',
      header: 'Name'
    },
    {
      key: 'php_framework',
      header: 'PHP Framework'
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <div className="dropdown">
          <div className={`status-pill status-${value}`}>
            {String(value)}
          </div>
        </div>
      )
    },
    {
      key: 'progress_percentage',
      header: 'Progress',
      render: (value) => (
        <div className="progress-bar">
          <div 
            className={`progress-fill ${getProgressColor(Number(value))}`}
            style={{ width: `${value}%` }}
          />
        </div>
      )
    },
    {
      key: 'component_count',
      header: 'Components'
    },
    {
      key: 'start_date',
      header: 'Start Date',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : '-'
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
        <h1 className="page-title">Projects</h1>
        <button 
          className="button button-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Add Project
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
              <label className="form-label">Status</label>
              <select 
                className="form-select"
                value={filters.status || ''}
                onChange={(e) => setFilters(prev => ({ 
                  ...prev, 
                  status: e.target.value as ProjectStatus || undefined 
                }))}
              >
                <option value="">All</option>
                {PROJECT_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Search</label>
              <input 
                type="text"
                className="form-input"
                value={filters.search || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value || undefined }))}
                placeholder="Search projects..."
              />
            </div>
          </div>
        )}
      </div>

      <DataTable 
        data={projects}
        columns={columns}
        loading={loading}
        emptyMessage="No projects found."
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Project</h2>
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
                  <label className="form-label">PHP Framework *</label>
                  <select 
                    className="form-select"
                    required
                    value={createForm.php_framework}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, php_framework: e.target.value as any }))}
                  >
                    {PHP_FRAMEWORK_OPTIONS.map(fw => (
                      <option key={fw} value={fw}>{fw}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Target Version *</label>
                  <input 
                    type="text"
                    className="form-input"
                    required
                    value={createForm.target_version}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, target_version: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input 
                    type="date"
                    className="form-input"
                    value={createForm.start_date || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, start_date: e.target.value || null }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date</label>
                  <input 
                    type="date"
                    className="form-input"
                    value={createForm.end_date || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, end_date: e.target.value || null }))}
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
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && selectedProject && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Project</h2>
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
                  <label className="form-label">Status</label>
                  <select 
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as ProjectStatus }))}
                  >
                    {PROJECT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Progress Percentage</label>
                  <input 
                    type="number"
                    className="form-input"
                    min="0"
                    max="100"
                    value={editForm.progress_percentage || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, progress_percentage: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input 
                    type="date"
                    className="form-input"
                    value={editForm.start_date || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, start_date: e.target.value || null }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date</label>
                  <input 
                    type="date"
                    className="form-input"
                    value={editForm.end_date || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, end_date: e.target.value || null }))}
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
                  Update Project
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