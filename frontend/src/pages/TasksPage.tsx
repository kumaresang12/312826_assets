import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import type {
  TaskResponse,
  TaskListParams,
  CreateTaskInput,
  UpdateTaskInput,
  TaskType,
  TaskStatus,
  Priority,
  ProjectResponse,
  DeveloperResponse
} from '../types'
import {
  TASK_TYPE_OPTIONS,
  TASK_STATUS_OPTIONS,
  PRIORITY_OPTIONS
} from '../types'
import {
  get_tasks,
  create_task,
  update_task,
  delete_task,
  get_projects,
  get_developers
} from '../api-client'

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

function TasksPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([])
  const [projects, setProjects] = useState<ProjectResponse[]>([])
  const [developers, setDevelopers] = useState<DeveloperResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<TaskListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null)
  const [form, setForm] = useState<CreateTaskInput>({
    project_id: '',
    title: '',
    task_type: 'controller_migration',
    priority: 'medium',
    estimated_hours: 1
  })

  const loadData = async (params: TaskListParams = {}) => {
    try {
      setLoading(true)
      setError(null)
      const response = await get_tasks(params)
      setTasks(response.tasks)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadProjects = async () => {
    try {
      const response = await get_projects()
      setProjects(response.projects)
    } catch (err) {
      console.error('Failed to load projects:', err)
    }
  }

  const loadDevelopers = async () => {
    try {
      const response = await get_developers()
      setDevelopers(response)
    } catch (err) {
      console.error('Failed to load developers:', err)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  useEffect(() => {
    loadProjects()
    loadDevelopers()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof TaskListParams, value: string | string[]) => {
    setFilters(prev => ({ ...prev, [key]: value === '' ? undefined : value }))
  }

  const handleCreate = async () => {
    try {
      const newTask = await create_task(form)
      setTasks(prev => [newTask, ...prev])
      setShowModal(false)
      setForm({
        project_id: '',
        title: '',
        task_type: 'controller_migration',
        priority: 'medium',
        estimated_hours: 1
      })
      setToast('Task created successfully')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const handleEdit = (task: TaskResponse) => {
    setEditingTask(task)
    setForm({
      project_id: task.project_id,
      title: task.title,
      description: task.description || undefined,
      task_type: task.task_type,
      priority: task.priority,
      assigned_to: task.assigned_to || undefined,
      estimated_hours: task.estimated_hours,
      laravel_file_path: task.laravel_file_path || undefined,
      spring_boot_file_path: task.spring_boot_file_path || undefined,
      notes: task.notes || undefined
    })
    setShowModal(true)
  }

  const handleUpdate = async () => {
    if (!editingTask) return
    try {
      const updateData: UpdateTaskInput = {
        ...form,
        status: editingTask.status,
        actual_hours: editingTask.actual_hours,
        description: form.description || undefined,
        assigned_to: form.assigned_to || undefined,
        laravel_file_path: form.laravel_file_path || undefined,
        spring_boot_file_path: form.spring_boot_file_path || undefined,
        notes: form.notes || undefined
      }
      const updated = await update_task(editingTask.id, updateData)
      setTasks(prev => prev.map(t => t.id === updated.id ? updated : t))
      setShowModal(false)
      setEditingTask(null)
      setToast('Task updated successfully')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return
    try {
      await delete_task(id)
      setTasks(prev => prev.filter(t => t.id !== id))
      setToast('Task deleted successfully')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const handleQuickStatusUpdate = async (task: TaskResponse, status: TaskStatus) => {
    try {
      const updateData: UpdateTaskInput = {
        project_id: task.project_id,
        title: task.title,
        description: task.description || undefined,
        task_type: task.task_type,
        status,
        priority: task.priority,
        assigned_to: task.assigned_to || undefined,
        estimated_hours: task.estimated_hours,
        actual_hours: task.actual_hours,
        laravel_file_path: task.laravel_file_path || undefined,
        spring_boot_file_path: task.spring_boot_file_path || undefined,
        notes: task.notes || undefined
      }
      const updated = await update_task(task.id, updateData)
      setTasks(prev => prev.map(t => t.id === updated.id ? updated : t))
      setToast('Status updated successfully')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const columns: Column<TaskResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'project_name', header: 'Project' },
    {
      key: 'task_type',
      header: 'Type',
      render: (value) => (
        <span className={`task-type-badge task-type-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          className={`status-pill status-${value}`}
          value={String(value)}
          onChange={(e) => handleQuickStatusUpdate(row, e.target.value as TaskStatus)}
          style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}
        >
          {TASK_STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      )
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (value) => (
        <span className={`priority-badge priority-${value}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'assigned_developer_name', header: 'Assigned To' },
    { key: 'estimated_hours', header: 'Est. Hours' },
    { key: 'actual_hours', header: 'Actual Hours' },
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
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={() => {
          setEditingTask(null)
          setForm({
            project_id: '',
            title: '',
            task_type: 'controller_migration',
            priority: 'medium',
            estimated_hours: 1
          })
          setShowModal(true)
        }}>
          + Add Task
        </button>
      </div>

      {error && (
        <div className="error-message">{error}</div>
      )}

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Project</label>
          <select
            className="filter-select"
            onChange={(e) => handleFilterChange('project_id', e.target.value)}
          >
            <option value="">All Projects</option>
            {projects.map(project => (
              <option key={project.id} value={project.id}>{project.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All</option>
            {TASK_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Assigned To</label>
          <select
            className="filter-select"
            onChange={(e) => handleFilterChange('assigned_to', e.target.value)}
          >
            <option value="">All Developers</option>
            {developers.map(dev => (
              <option key={dev.id} value={dev.id}>{dev.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Task Types</label>
          <MultiSelect
            options={TASK_TYPE_OPTIONS}
            value={Array.isArray(filters.task_type) ? filters.task_type : []}
            onChange={(value) => handleFilterChange('task_type', value.length > 0 ? value : [])}
            placeholder="Select types..."
          />
        </div>
      </div>

      <DataTable
        data={tasks}
        columns={columns}
        loading={loading}
        emptyMessage="No tasks found. Create your first task to get started."
      />

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingTask ? 'Edit Task' : 'Create Task'}
              </h3>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Project *</label>
                <select
                  className="form-select"
                  value={form.project_id}
                  onChange={(e) => setForm(prev => ({ ...prev, project_id: e.target.value }))}
                >
                  <option value="">Select Project</option>
                  {projects.map(project => (
                    <option key={project.id} value={project.id}>{project.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.title}
                  onChange={(e) => setForm(prev => ({ ...prev, title: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={form.description || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value || undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Task Type *</label>
                <select
                  className="form-select"
                  value={form.task_type}
                  onChange={(e) => setForm(prev => ({ ...prev, task_type: e.target.value as TaskType }))}
                >
                  {TASK_TYPE_OPTIONS.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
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
                <label className="form-label">Assigned To</label>
                <select
                  className="form-select"
                  value={form.assigned_to || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, assigned_to: e.target.value || undefined }))}
                >
                  <option value="">Unassigned</option>
                  {developers.map(dev => (
                    <option key={dev.id} value={dev.id}>{dev.name}</option>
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
                <label className="form-label">Laravel File Path</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.laravel_file_path || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, laravel_file_path: e.target.value || undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Spring Boot File Path</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.spring_boot_file_path || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, spring_boot_file_path: e.target.value || undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  value={form.notes || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value || undefined }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={editingTask ? handleUpdate : handleCreate}
                disabled={!form.project_id || !form.title}
              >
                {editingTask ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default TasksPage