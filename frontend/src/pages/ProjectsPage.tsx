import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import type {
  ProjectResponse,
  ProjectListParams,
  CreateProjectInput,
  UpdateProjectInput,
  Priority,
  ProjectStatus,
  DatabaseType,
  CodebaseSize
} from '../types'
import {
  PRIORITY_OPTIONS,
  PROJECT_STATUS_OPTIONS,
  DATABASE_TYPE_OPTIONS,
  CODEBASE_SIZE_OPTIONS
} from '../types'
import { get_projects, create_project, update_project, delete_project } from '../api-client'

interface MultiSelectProps {
  options: readonly string[];
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
}

function MultiSelect({ options, value, onChange, placeholder = 'Select...' }: MultiSelectProps) {
  const [isOpen, setIsOpen] = useState(false)

  const toggleOption = (option: string) => {
    const newValue = value.includes(option)
      ? value.filter(v => v !== option)
      : [...value, option]
    onChange(newValue)
  }

  const removeOption = (option: string) => {
    onChange(value.filter(v => v !== option))
  }

  return (
    <div className="multiselect">
      <div className="multiselect-display" onClick={() => setIsOpen(!isOpen)}>
        {value.length === 0 ? (
          <span style={{ color: '#9ca3af' }}>{placeholder}</span>
        ) : (
          <div className="selected-tags">
            {value.map(v => (
              <span key={v} className="selected-tag">
                {v}
                <button type="button" onClick={(e) => {
                  e.stopPropagation()
                  removeOption(v)
                }}>×</button>
              </span>
            ))}
          </div>
        )}
      </div>
      {isOpen && (
        <div className="multiselect-dropdown">
          {options.map(option => (
            <div
              key={option}
              className="multiselect-option"
              onClick={() => toggleOption(option)}
            >
              <input
                type="checkbox"
                checked={value.includes(option)}
                readOnly
              />
              {option}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<ProjectListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingProject, setEditingProject] = useState<ProjectResponse | null>(null)
  const [form, setForm] = useState<CreateProjectInput>({
    name: '',
    description: '',
    priority: 'medium',
    estimated_hours: 1,
    database_type: 'mysql',
    codebase_size: 'small'
  })
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)

  const loadData = async (params: ProjectListParams = {}) => {
    try {
      setLoading(true)
      setError(null)
      const response = await get_projects(params)
      setProjects(response.projects)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof ProjectListParams, value: string) => {
    if (key === 'search') {
      if (debounce) clearTimeout(debounce)
      const timer = setTimeout(() => {
        setFilters(prev => ({ ...prev, [key]: value || undefined }))
      }, 300)
      setDebounce(timer)
    } else {
      setFilters(prev => ({ ...prev, [key]: value || undefined }))
    }
  }

  const handleCreate = async () => {
    try {
      const newProject = await create_project(form)
      setProjects(prev => [newProject, ...prev])
      setShowModal(false)
      setForm({
        name: '',
        description: '',
        priority: 'medium',
        estimated_hours: 1,
        database_type: 'mysql',
        codebase_size: 'small'
      })
      setToast('Project created successfully')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const handleEdit = (project: ProjectResponse) => {
    setEditingProject(project)
    setForm({
      name: project.name,
      description: project.description,
      priority: project.priority,
      estimated_hours: project.estimated_hours,
      laravel_version: project.laravel_version || undefined,
      target_spring_boot_version: project.target_spring_boot_version || undefined,
      database_type: project.database_type,
      codebase_size: project.codebase_size,
      deadline: project.deadline || undefined
    })
    setShowModal(true)
  }

  const handleUpdate = async () => {
    if (!editingProject) return
    try {
      const updateData: UpdateProjectInput = {
        ...form,
        status: editingProject.status,
        actual_hours: editingProject.actual_hours,
        database_type: form.database_type || 'mysql',
        codebase_size: form.codebase_size || 'small'
      }
      const updated = await update_project(editingProject.id, updateData)
      setProjects(prev => prev.map(p => p.id === updated.id ? updated : p))
      setShowModal(false)
      setEditingProject(null)
      setToast('Project updated successfully')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this project?')) return
    try {
      await delete_project(id)
      setProjects(prev => prev.filter(p => p.id !== id))
      setToast('Project deleted successfully')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const handleQuickStatusUpdate = async (project: ProjectResponse, status: ProjectStatus) => {
    try {
      const updateData: UpdateProjectInput = {
        name: project.name,
        description: project.description,
        priority: project.priority,
        status,
        estimated_hours: project.estimated_hours,
        actual_hours: project.actual_hours,
        laravel_version: project.laravel_version || undefined,
        target_spring_boot_version: project.target_spring_boot_version || undefined,
        database_type: project.database_type,
        codebase_size: project.codebase_size,
        deadline: project.deadline || undefined
      }
      const updated = await update_project(project.id, updateData)
      setProjects(prev => prev.map(p => p.id === updated.id ? updated : p))
      setToast('Status updated successfully')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const handleQuickPriorityUpdate = async (project: ProjectResponse, priority: Priority) => {
    try {
      const updateData: UpdateProjectInput = {
        name: project.name,
        description: project.description,
        priority,
        status: project.status,
        estimated_hours: project.estimated_hours,
        actual_hours: project.actual_hours,
        laravel_version: project.laravel_version || undefined,
        target_spring_boot_version: project.target_spring_boot_version || undefined,
        database_type: project.database_type,
        codebase_size: project.codebase_size,
        deadline: project.deadline || undefined
      }
      const updated = await update_project(project.id, updateData)
      setProjects(prev => prev.map(p => p.id === updated.id ? updated : p))
      setToast('Priority updated successfully')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const columns: Column<ProjectResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          className={`status-pill status-${value}`}
          value={String(value)}
          onChange={(e) => handleQuickStatusUpdate(row, e.target.value as ProjectStatus)}
          style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}
        >
          {PROJECT_STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      )
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (value, row) => (
        <select
          className={`priority-badge priority-${value}`}
          value={String(value)}
          onChange={(e) => handleQuickPriorityUpdate(row, e.target.value as Priority)}
          style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}
        >
          {PRIORITY_OPTIONS.map(p => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      )
    },
    {
      key: 'completion_percentage',
      header: 'Progress',
      render: (value) => {
        const percentage = Number(value)
        let progressClass = 'progress-low'
        if (percentage > 70) progressClass = 'progress-high'
        else if (percentage > 30) progressClass = 'progress-medium'
        
        return (
          <div>
            <div className="progress-bar">
              <div 
                className={`progress-fill ${progressClass}`}
                style={{ width: `${percentage}%` }}
              />
            </div>
            <span style={{ fontSize: '12px', color: '#6b7280' }}>{percentage}%</span>
          </div>
        )
      }
    },
    { key: 'estimated_hours', header: 'Est. Hours' },
    { key: 'actual_hours', header: 'Actual Hours' },
    {
      key: 'deadline',
      header: 'Deadline',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : '-'
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn-icon" onClick={() => handleEdit(row)} title="Edit">
            ✏️
          </button>
          <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">
            🗑️
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}

      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <button className="btn btn-primary" onClick={() => {
          setEditingProject(null)
          setForm({
            name: '',
            description: '',
            priority: 'medium',
            estimated_hours: 1,
            database_type: 'mysql',
            codebase_size: 'small'
          })
          setShowModal(true)
        }}>
          + Add Project
        </button>
      </div>

      {error && (
        <div className="error-message">{error}</div>
      )}

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search projects..."
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All</option>
            {PROJECT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select
            className="filter-select"
            onChange={(e) => handleFilterChange('priority', e.target.value)}
          >
            <option value="">All</option>
            {PRIORITY_OPTIONS.map(priority => (
              <option key={priority} value={priority}>{priority}</option>
            ))}
          </select>
        </div>
        <button className="btn btn-secondary" onClick={() => loadData(filters)} title="Refresh">
          🔄
        </button>
      </div>

      <DataTable
        data={projects}
        columns={columns}
        loading={loading}
        emptyMessage="No projects found. Create your first project to get started."
      />

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingProject ? 'Edit Project' : 'Create Project'}
              </h3>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea
                  className="form-textarea"
                  value={form.description}
                  onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Priority *</label>
                <select
                  className="form-select"
                  value={form.priority}
                  onChange={(e) => setForm(prev => ({ ...prev, priority: e.target.value as Priority }))}
                >
                  {PRIORITY_OPTIONS.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours *</label>
                <input
                  type="number"
                  className="form-input"
                  min="1"
                  value={form.estimated_hours}
                  onChange={(e) => setForm(prev => ({ ...prev, estimated_hours: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Laravel Version</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.laravel_version || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, laravel_version: e.target.value || undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Target Spring Boot Version</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.target_spring_boot_version || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, target_spring_boot_version: e.target.value || undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Database Type</label>
                <select
                  className="form-select"
                  value={form.database_type || 'mysql'}
                  onChange={(e) => setForm(prev => ({ ...prev, database_type: e.target.value as DatabaseType }))}
                >
                  {DATABASE_TYPE_OPTIONS.map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Codebase Size</label>
                <select
                  className="form-select"
                  value={form.codebase_size || 'small'}
                  onChange={(e) => setForm(prev => ({ ...prev, codebase_size: e.target.value as CodebaseSize }))}
                >
                  {CODEBASE_SIZE_OPTIONS.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Deadline</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.deadline || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, deadline: e.target.value || undefined }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={editingProject ? handleUpdate : handleCreate}
                disabled={!form.name || !form.description}
              >
                {editingProject ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ProjectsPage