import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_tasks, create_task, update_task, delete_task, get_modules } from '../api-client'
import type { TaskResponse, TaskRequest, TaskListParams, ModuleResponse } from '../types'
import { TASK_STATUS_OPTIONS, TASK_TYPE_OPTIONS } from '../types'

export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([])
  const [modules, setModules] = useState<ModuleResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)

  const [filters, setFilters] = useState<TaskListParams>({})
  const [form, setForm] = useState<TaskRequest>({
    title: '',
    description: '',
    type: 'analysis',
    status: 'todo',
    assignee: '',
    module_id: '',
    estimated_hours: undefined,
    actual_hours: 0,
    due_date: undefined
  })

  const loadTasks = async (params: TaskListParams = {}) => {
    try {
      setError(null)
      const response = await get_tasks(params)
      setTasks(response.items)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadModules = async () => {
    try {
      const response = await get_modules()
      setModules(response.items)
    } catch (e) {
      console.error('Failed to load modules:', e)
    }
  }

  useEffect(() => {
    loadTasks(filters)
  }, [filters])

  useEffect(() => {
    loadModules()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof TaskListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined
    }))
  }

  const openCreateModal = () => {
    setEditingTask(null)
    setForm({
      title: '',
      description: '',
      type: 'analysis',
      status: 'todo',
      assignee: '',
      module_id: modules[0]?.id || '',
      estimated_hours: undefined,
      actual_hours: 0,
      due_date: undefined
    })
    setShowModal(true)
  }

  const openEditModal = (task: TaskResponse) => {
    setEditingTask(task)
    setForm({
      title: task.title,
      description: task.description,
      type: task.type,
      status: task.status,
      assignee: task.assignee || '',
      module_id: task.module_id,
      estimated_hours: task.estimated_hours || undefined,
      actual_hours: task.actual_hours,
      due_date: task.due_date || undefined
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const payload = {
        ...form,
        assignee: form.assignee || undefined,
        estimated_hours: form.estimated_hours || undefined,
        due_date: form.due_date || undefined
      }
      if (editingTask) {
        const updated = await update_task(editingTask.id, payload)
        setTasks(prev => prev.map(t => t.id === updated.id ? updated : t))
        setToast('Task updated successfully')
      } else {
        const created = await create_task(payload)
        setTasks(prev => [...prev, created])
        setToast('Task created successfully')
      }
      setShowModal(false)
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return
    setDeleting(id)
    try {
      await delete_task(id)
      setTasks(prev => prev.filter(t => t.id !== id))
      setToast('Task deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setDeleting(null)
    }
  }

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  }

  const columns: Column<TaskResponse>[] = [
    { key: 'title', header: 'Title' },
    { 
      key: 'type', 
      header: 'Type',
      render: (value) => (
        <span className={`status-pill type-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    { 
      key: 'assignee', 
      header: 'Assignee',
      render: (value) => value ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div className="avatar">
            {getInitials(String(value))}
          </div>
          {String(value)}
        </div>
      ) : '-'
    },
    { key: 'module_id', header: 'Module ID' },
    { 
      key: 'due_date', 
      header: 'Due Date',
      render: (value) => value ? String(value) : '-'
    },
    { 
      key: 'estimated_hours', 
      header: 'Est. Hours',
      render: (value) => value ? String(value) : '-'
    },
    { key: 'actual_hours', header: 'Actual Hours' }
  ]

  if (loading) {
    return <div className="loading">Loading tasks...</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-secondary btn-icon"
            onClick={() => loadTasks(filters)}
            title="Refresh"
          >
            ↻
          </button>
          <button className="btn btn-primary" onClick={openCreateModal}>
            + Add Task
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select 
            className="filter-select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Status</option>
            {TASK_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>
                {status.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Assignee</label>
          <input 
            type="text"
            className="filter-input"
            placeholder="Filter by assignee"
            value={filters.assignee || ''}
            onChange={(e) => handleFilterChange('assignee', e.target.value)}
          />
        </div>

        <div className="filter-group">
          <label className="filter-label">Module</label>
          <select 
            className="filter-select"
            value={filters.module_id || ''}
            onChange={(e) => handleFilterChange('module_id', e.target.value)}
          >
            <option value="">All Modules</option>
            {modules.map(module => (
              <option key={module.id} value={module.id}>
                {module.name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input 
            type="text"
            className="filter-input"
            placeholder="Search tasks"
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
      </div>

      {error && (
        <div className="error">
          Error: {error}
        </div>
      )}

      <DataTable 
        data={tasks}
        columns={columns}
        actions={(task) => (
          <div style={{ display: 'flex', gap: '0.25rem' }}>
            <button 
              className="btn btn-secondary btn-icon"
              onClick={() => openEditModal(task)}
              title="Edit"
            >
              ✎
            </button>
            <button 
              className="btn btn-secondary btn-icon"
              onClick={() => handleDelete(task.id)}
              disabled={deleting === task.id}
              title="Delete"
            >
              {deleting === task.id ? '...' : '🗑'}
            </button>
          </div>
        )}
      />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingTask ? 'Edit Task' : 'Create Task'}
              </h2>
              <button className="close-btn" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input 
                  type="text"
                  className="form-input"
                  value={form.title}
                  onChange={(e) => setForm(prev => ({ ...prev, title: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea 
                  className="form-textarea"
                  value={form.description}
                  onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Type *</label>
                <select 
                  className="form-select"
                  value={form.type}
                  onChange={(e) => setForm(prev => ({ ...prev, type: e.target.value as any }))}
                  required
                >
                  {TASK_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Module *</label>
                <select 
                  className="form-select"
                  value={form.module_id}
                  onChange={(e) => setForm(prev => ({ ...prev, module_id: e.target.value }))}
                  required
                >
                  <option value="">Select Module</option>
                  {modules.map(module => (
                    <option key={module.id} value={module.id}>
                      {module.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input 
                  type="text"
                  className="form-input"
                  value={form.assignee}
                  onChange={(e) => setForm(prev => ({ ...prev, assignee: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input 
                  type="number"
                  className="form-input"
                  value={form.estimated_hours || ''}
                  onChange={(e) => setForm(prev => ({ 
                    ...prev, 
                    estimated_hours: e.target.value ? Number(e.target.value) : undefined 
                  }))}
                  min="0"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input 
                  type="date"
                  className="form-input"
                  value={form.due_date || ''}
                  onChange={(e) => setForm(prev => ({ 
                    ...prev, 
                    due_date: e.target.value || undefined 
                  }))}
                />
              </div>

              <div className="form-actions">
                <button 
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : editingTask ? 'Update' : 'Create'}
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