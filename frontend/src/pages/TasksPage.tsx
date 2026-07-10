import { useState, useEffect } from 'react'
import { get_tasks, create_task, update_task, delete_task, get_projects, get_users } from '../api-client'
import type { TaskResponse, TaskCreateRequest, TaskUpdateRequest, TaskListParams, ProjectResponse, UserResponse } from '../types'
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([])
  const [projects, setProjects] = useState<ProjectResponse[]>([])
  const [users, setUsers] = useState<UserResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<TaskListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null)
  const [createForm, setCreateForm] = useState<TaskCreateRequest>({ title: '', project_id: '', status: 'todo', priority: 'medium' })
  const [editForm, setEditForm] = useState<TaskUpdateRequest>({})
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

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

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!createForm.title || !createForm.project_id) return

    setSubmitting(true)
    try {
      const newTask = await create_task(createForm)
      setTasks(prev => [newTask, ...prev])
      setShowCreateModal(false)
      setCreateForm({ title: '', project_id: '', status: 'todo', priority: 'medium' })
      setToast('Task created successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingTask) return

    setSubmitting(true)
    try {
      const updatedTask = await update_task(editingTask.id, editForm)
      setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t))
      setShowEditModal(false)
      setEditingTask(null)
      setEditForm({})
      setToast('Task updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return

    try {
      await delete_task(id)
      setTasks(prev => prev.filter(t => t.id !== id))
      setToast('Task deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleStatusChange = async (task: TaskResponse, newStatus: string) => {
    try {
      const updatedTask = await update_task(task.id, { status: newStatus as any })
      setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t))
      setToast('Status updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handlePriorityChange = async (task: TaskResponse, newPriority: string) => {
    try {
      const updatedTask = await update_task(task.id, { priority: newPriority as any })
      setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t))
      setToast('Priority updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (task: TaskResponse) => {
    setEditingTask(task)
    setEditForm({
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      assignee_id: task.assignee?.id,
      due_date: task.due_date,
      estimated_hours: task.estimated_hours,
      actual_hours: task.actual_hours
    })
    setShowEditModal(true)
  }

  const columns: Column<TaskResponse>[] = [
    {
      key: 'title',
      header: 'Title',
      render: (_, task) => (
        <div>
          <div className="font-medium">{task.title}</div>
          {task.description && (
            <div className="text-sm text-gray-500 mt-1">{task.description}</div>
          )}
        </div>
      )
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (_, task) => (
        <select
          value={task.priority}
          onChange={(e) => handlePriorityChange(task, e.target.value)}
          className={`status-pill priority-${task.priority} border-0`}
        >
          {TASK_PRIORITY_OPTIONS.map(priority => (
            <option key={priority} value={priority}>{priority}</option>
          ))}
        </select>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (_, task) => (
        <select
          value={task.status}
          onChange={(e) => handleStatusChange(task, e.target.value)}
          className={`status-pill status-${task.status} border-0`}
        >
          {TASK_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status.replace('_', ' ')}</option>
          ))}
        </select>
      )
    },
    {
      key: 'project',
      header: 'Project',
      render: (_, task) => (
        <div>
          <div className="font-medium">{task.project.name}</div>
          <span className={`status-pill status-${task.project.status}`}>
            {task.project.status.replace('_', ' ')}
          </span>
        </div>
      )
    },
    {
      key: 'assignee',
      header: 'Assignee',
      render: (_, task) => (
        task.assignee ? (
          <div className="flex items-center gap-2">
            <div className="avatar">
              {task.assignee.avatar_url ? (
                <img src={task.assignee.avatar_url} alt="" />
              ) : (
                `${task.assignee.first_name[0]}${task.assignee.last_name[0]}`
              )}
            </div>
            <div>
              <div>{task.assignee.first_name} {task.assignee.last_name}</div>
              <div className="text-sm text-gray-500">{task.assignee.email}</div>
            </div>
          </div>
        ) : (
          <span className="text-gray-400">Unassigned</span>
        )
      )
    },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (value, task) => (
        value ? (
          <div className={task.is_overdue ? 'overdue' : ''}>
            {new Date(value as string).toLocaleDateString()}
            {task.is_overdue && <div className="text-xs">Overdue</div>}
          </div>
        ) : '—'
      )
    },
    {
      key: 'estimated_hours',
      header: 'Estimated Hours',
      render: (value) => value ? `${value}h` : '—'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, task) => (
        <div className="actions">
          <button
            onClick={() => openEditModal(task)}
            className="btn btn-sm btn-secondary"
          >
            Edit
          </button>
          <button
            onClick={() => handleDelete(task.id)}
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
        <h1 className="page-title">Tasks</h1>
        <p className="page-subtitle">Manage and track your tasks</p>
      </div>

      <div className="page-body">
        <div className="card">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                className="input"
                placeholder="Search tasks..."
                value={filters.search || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
              />
            </div>

            <div className="filter-group">
              <label className="filter-label">Project</label>
              <select
                className="select"
                value={filters.project_id || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, project_id: e.target.value || undefined }))}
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
                className="select"
                value={filters.assignee_id || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, assignee_id: e.target.value || undefined }))}
              >
                <option value="">All Assignees</option>
                {users.map(user => (
                  <option key={user.id} value={user.id}>
                    {user.first_name} {user.last_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="select"
                value={filters.status || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any }))}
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
                className="select"
                value={filters.priority || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, priority: e.target.value as any }))}
              >
                <option value="">All Priorities</option>
                {TASK_PRIORITY_OPTIONS.map(priority => (
                  <option key={priority} value={priority}>{priority}</option>
                ))}
              </select>
            </div>

            <div style={{ marginLeft: 'auto' }}>
              <button
                onClick={() => setShowCreateModal(true)}
                className="btn btn-primary"
              >
                + Add Task
              </button>
            </div>
          </div>

          <DataTable
            data={tasks}
            columns={columns}
            loading={loading}
            error={error}
            emptyMessage="No tasks found"
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Create Task</h2>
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
                  <label className="form-label">Title *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.title}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, title: e.target.value }))}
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
                  <label className="form-label">Project *</label>
                  <select
                    className="form-select"
                    value={createForm.project_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, project_id: e.target.value }))}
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
                    className="form-select"
                    value={createForm.assignee_id || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, assignee_id: e.target.value || undefined }))}
                  >
                    <option value="">Unassigned</option>
                    {users.map(user => (
                      <option key={user.id} value={user.id}>
                        {user.first_name} {user.last_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={createForm.priority}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, priority: e.target.value as any }))}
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
                    value={createForm.due_date || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, due_date: e.target.value || undefined }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    value={createForm.estimated_hours || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))}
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
                  {submitting ? 'Creating...' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingTask && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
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
                  <label className="form-label">Title</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.title || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, title: e.target.value || undefined }))}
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
                  <label className="form-label">Assignee</label>
                  <select
                    className="form-select"
                    value={editForm.assignee_id || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, assignee_id: e.target.value || undefined }))}
                  >
                    <option value="">Unassigned</option>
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
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as any || undefined }))}
                  >
                    {TASK_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={editForm.priority || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, priority: e.target.value as any || undefined }))}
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
                    value={editForm.due_date || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, due_date: e.target.value || undefined }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    value={editForm.estimated_hours || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Actual Hours</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    value={editForm.actual_hours || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, actual_hours: e.target.value ? Number(e.target.value) : undefined }))}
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
                  {submitting ? 'Updating...' : 'Update Task'}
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