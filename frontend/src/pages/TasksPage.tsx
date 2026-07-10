import { useState, useEffect } from 'react'
import DataTable from '../components/DataTable'
import { get_tasks, create_task, update_task, delete_task, get_projects, get_users } from '../api-client'
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types'
import type { TaskResponse, TaskRequest, TaskListParams, ProjectResponse, UserResponse } from '../types'
import type { Column } from '../components/DataTable'

export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([])
  const [projects, setProjects] = useState<ProjectResponse[]>([])
  const [users, setUsers] = useState<UserResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<TaskListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null)
  const [form, setForm] = useState<TaskRequest>({
    title: '',
    description: '',
    project_id: '',
    assignee_id: null,
    status: 'todo',
    priority: 'medium',
    due_date: null,
    estimated_hours: null
  })
  const [toast, setToast] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const loadTasks = async (params: TaskListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_tasks(params)
      setTasks(response.data)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadProjects = async () => {
    try {
      const response = await get_projects()
      setProjects(response.data)
    } catch (err) {
      console.error('Failed to load projects:', err)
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
    loadTasks(filters)
  }, [filters])

  useEffect(() => {
    loadProjects()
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
      if (editingTask) {
        const updated = await update_task(editingTask.id, form)
        setToast('Task updated successfully')
        setTasks(tasks.map(t => t.id === editingTask.id ? updated : t))
      } else {
        const newTask = await create_task(form)
        setToast('Task created successfully')
        setTasks([...tasks, newTask])
      }
      setShowModal(false)
      setEditingTask(null)
      setForm({
        title: '',
        description: '',
        project_id: '',
        assignee_id: null,
        status: 'todo',
        priority: 'medium',
        due_date: null,
        estimated_hours: null
      })
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const handleEdit = (task: TaskResponse) => {
    setEditingTask(task)
    setForm({
      title: task.title,
      description: task.description ?? '',
      project_id: task.project_id,
      assignee_id: task.assignee_id,
      status: task.status,
      priority: task.priority,
      due_date: task.due_date,
      estimated_hours: task.estimated_hours
    })
    setShowModal(true)
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return
    
    setActionLoading(id)
    try {
      await delete_task(id)
      setTasks(tasks.filter(t => t.id !== id))
      setToast('Task deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const handleStatusUpdate = async (task: TaskResponse, newStatus: string) => {
    setActionLoading(task.id)
    
    try {
      const updated = await update_task(task.id, {
        title: task.title,
        description: task.description ?? '',
        project_id: task.project_id,
        assignee_id: task.assignee_id,
        status: newStatus as any,
        priority: task.priority,
        due_date: task.due_date,
        estimated_hours: task.estimated_hours
      })
      setTasks(tasks.map(t => t.id === task.id ? updated : t))
      setToast('Task status updated')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const handlePriorityUpdate = async (task: TaskResponse, newPriority: string) => {
    setActionLoading(task.id)
    
    try {
      const updated = await update_task(task.id, {
        title: task.title,
        description: task.description ?? '',
        project_id: task.project_id,
        assignee_id: task.assignee_id,
        status: task.status,
        priority: newPriority as any,
        due_date: task.due_date,
        estimated_hours: task.estimated_hours
      })
      setTasks(tasks.map(t => t.id === task.id ? updated : t))
      setToast('Task priority updated')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const columns: Column<TaskResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'project_name', header: 'Project' },
    { key: 'assignee_name', header: 'Assignee', render: (name: TaskResponse[keyof TaskResponse]) => name || 'Unassigned' },
    {
      key: 'status',
      header: 'Status',
      render: (status: TaskResponse[keyof TaskResponse], task: TaskResponse) => (
        <select
          className={`badge badge-${String(status).replace('_', '-')}`}
          value={String(status)}
          onChange={(e) => handleStatusUpdate(task, e.target.value)}
          disabled={actionLoading === task.id}
          style={{ border: 'none', background: 'transparent' }}
        >
          {TASK_STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      )
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (priority: TaskResponse[keyof TaskResponse], task: TaskResponse) => (
        <select
          className={`badge badge-${priority}`}
          value={String(priority)}
          onChange={(e) => handlePriorityUpdate(task, e.target.value)}
          disabled={actionLoading === task.id}
          style={{ border: 'none', background: 'transparent' }}
        >
          {TASK_PRIORITY_OPTIONS.map(p => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      )
    },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (date: TaskResponse[keyof TaskResponse]) => date ? new Date(String(date)).toLocaleDateString() : 'No due date'
    },
    {
      key: 'is_overdue',
      header: 'Status',
      render: (isOverdue: TaskResponse[keyof TaskResponse]) => isOverdue ? <span className="badge badge-overdue">OVERDUE</span> : null
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_: TaskResponse[keyof TaskResponse], task: TaskResponse) => (
        <div className="actions">
          <button
            className="action-btn"
            onClick={() => handleEdit(task)}
            disabled={actionLoading === task.id}
          >
            ✏️
          </button>
          <button
            className="action-btn"
            onClick={() => handleDelete(task.id)}
            disabled={actionLoading === task.id}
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
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          + Add Task
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search tasks..."
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Project</label>
          <select
            className="filter-input"
            value={filters.project_id || ''}
            onChange={(e) => setFilters({ ...filters, project_id: e.target.value })}
          >
            <option value="">All Projects</option>
            {projects.map(project => (
              <option key={project.id} value={project.id}>{project.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Assignee</label>
          <select
            className="filter-input"
            value={filters.assignee_id || ''}
            onChange={(e) => setFilters({ ...filters, assignee_id: e.target.value })}
          >
            <option value="">All Assignees</option>
            {users.map(user => (
              <option key={user.id} value={user.id}>{user.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-input"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
          >
            <option value="">All Statuses</option>
            {TASK_STATUS_OPTIONS.map(status => (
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
            {TASK_PRIORITY_OPTIONS.map(priority => (
              <option key={priority} value={priority}>{priority}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable data={tasks} columns={columns} loading={loading} error={error} />

      {showModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">{editingTask ? 'Edit Task' : 'Create Task'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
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
                <label className="form-label">Project *</label>
                <select
                  className="form-input"
                  value={form.project_id}
                  onChange={(e) => setForm({ ...form, project_id: e.target.value })}
                  required
                >
                  <option value="">Select Project</option>
                  {projects.map(project => (
                    <option key={project.id} value={project.id}>{project.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select
                  className="form-input"
                  value={form.assignee_id || ''}
                  onChange={(e) => setForm({ ...form, assignee_id: e.target.value || null })}
                >
                  <option value="">No Assignee</option>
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
                  {TASK_STATUS_OPTIONS.map(status => (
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
                  {TASK_PRIORITY_OPTIONS.map(priority => (
                    <option key={priority} value={priority}>{priority}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.due_date || ''}
                  onChange={(e) => setForm({ ...form, due_date: e.target.value || null })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  className="form-input"
                  value={form.estimated_hours || ''}
                  onChange={(e) => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : null })}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={actionLoading === 'submit'}>
                  {actionLoading === 'submit' ? 'Saving...' : (editingTask ? 'Update' : 'Create')}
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