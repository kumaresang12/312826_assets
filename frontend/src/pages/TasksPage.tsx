import React, { useState, useEffect } from 'react'
import { get_tasks, create_task, update_task, delete_task, get_projects, get_users } from '../api-client'
import DataTable from '../components/DataTable'
import type { 
  TaskResponse, 
  TaskListParams, 
  CreateTaskInput, 
  ProjectResponse,
  UserResponse
} from '../types'
import { TASK_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types'

export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([])
  const [projects, setProjects] = useState<ProjectResponse[]>([])
  const [users, setUsers] = useState<UserResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<TaskListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null)
  const [form, setForm] = useState<CreateTaskInput>({
    title: '',
    description: '',
    status: 'TODO',
    priority: 'MEDIUM',
    project_id: '',
    assigned_to_id: '',
    due_date: '',
    estimated_hours: undefined
  })
  const [toast, setToast] = useState<string | null>(null)

  const loadData = async (filterParams?: TaskListParams) => {
    try {
      const response = await get_tasks(filterParams || filters)
      setTasks(response.data)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const loadProjects = async () => {
    try {
      const response = await get_projects()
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
      await Promise.all([loadData(), loadProjects(), loadUsers()])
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
      const newTask = await create_task({
        ...form,
        assigned_to_id: form.assigned_to_id || null,
        due_date: form.due_date || null,
        estimated_hours: form.estimated_hours || null
      })
      setTasks([...tasks, newTask])
      setShowModal(false)
      setForm({
        title: '',
        description: '',
        status: 'TODO',
        priority: 'MEDIUM',
        project_id: '',
        assigned_to_id: '',
        due_date: '',
        estimated_hours: undefined
      })
      setToast('Task created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingTask) return

    try {
      const updatedTask = await update_task(editingTask.id, {
        ...form,
        assigned_to_id: form.assigned_to_id || null,
        due_date: form.due_date || null,
        estimated_hours: form.estimated_hours || null
      })
      setTasks(tasks.map(t => t.id === editingTask.id ? updatedTask : t))
      setShowModal(false)
      setEditingTask(null)
      setToast('Task updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return

    try {
      await delete_task(id)
      setTasks(tasks.filter(t => t.id !== id))
      setToast('Task deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (task: TaskResponse) => {
    setEditingTask(task)
    setForm({
      title: task.title,
      description: task.description || '',
      status: task.status,
      priority: task.priority,
      project_id: task.project_id,
      assigned_to_id: task.assigned_to_id || '',
      due_date: task.due_date || '',
      estimated_hours: task.estimated_hours || undefined
    })
    setShowModal(true)
  }

  const openCreateModal = () => {
    setEditingTask(null)
    setForm({
      title: '',
      description: '',
      status: 'TODO',
      priority: 'MEDIUM',
      project_id: '',
      assigned_to_id: '',
      due_date: '',
      estimated_hours: undefined
    })
    setShowModal(true)
  }

  const columns = [
    { key: 'title' as keyof TaskResponse, header: 'Title' },
    { 
      key: 'status' as keyof TaskResponse, 
      header: 'Status',
      render: (value: TaskResponse[keyof TaskResponse]) => (
        <span className={`status-pill status-${String(value).toLowerCase()}`}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    { 
      key: 'priority' as keyof TaskResponse, 
      header: 'Priority',
      render: (value: TaskResponse[keyof TaskResponse]) => (
        <span className={`priority-badge priority-${String(value).toLowerCase()}`}>
          {String(value)}
        </span>
      )
    },
    { 
      key: 'project' as keyof TaskResponse, 
      header: 'Project',
      render: (value: TaskResponse[keyof TaskResponse]) => (value as any)?.name || ''
    },
    { 
      key: 'assigned_to' as keyof TaskResponse, 
      header: 'Assigned To',
      render: (value: TaskResponse[keyof TaskResponse]) => (value as any)?.name || 'Unassigned'
    },
    { key: 'due_date' as keyof TaskResponse, header: 'Due Date' },
    { 
      key: 'is_overdue' as keyof TaskResponse, 
      header: 'Overdue',
      render: (value: TaskResponse[keyof TaskResponse]) => Boolean(value) ? '⚠️' : ''
    },
    {
      key: 'id' as keyof TaskResponse,
      header: 'Actions',
      render: (_: TaskResponse[keyof TaskResponse], row: TaskResponse) => (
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
          <label className="filter-label">Title</label>
          <input
            type="text"
            className="filter-input"
            value={filters.title || ''}
            onChange={(e) => setFilters({ ...filters, title: e.target.value })}
            placeholder="Filter by title..."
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
            {TASK_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select
            className="filter-select"
            value={filters.priority || ''}
            onChange={(e) => setFilters({ ...filters, priority: e.target.value as any })}
          >
            <option value="">All Priorities</option>
            {PRIORITY_OPTIONS.map(priority => (
              <option key={priority} value={priority}>{priority}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Project</label>
          <select
            className="filter-select"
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
          <label className="filter-label">Assigned To</label>
          <select
            className="filter-select"
            value={filters.assigned_to_id || ''}
            onChange={(e) => setFilters({ ...filters, assigned_to_id: e.target.value })}
          >
            <option value="">All Users</option>
            {users.map(user => (
              <option key={user.id} value={user.id}>{user.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="actions-bar">
        <h3>Tasks</h3>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Task
        </button>
      </div>

      <DataTable
        data={tasks}
        columns={columns}
        loading={loading}
        emptyMessage="No tasks found"
        rowClassName={(task) => task.is_overdue ? 'overdue-row' : ''}
      />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingTask ? 'Edit Task' : 'Create Task'}
              </h3>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>
                ✕
              </button>
            </div>
            <div className="modal-content">
              <form onSubmit={editingTask ? handleEdit : handleCreate}>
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
                    {TASK_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value as any })}
                  >
                    {PRIORITY_OPTIONS.map(priority => (
                      <option key={priority} value={priority}>{priority}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Project *</label>
                  <select
                    className="form-select"
                    value={form.project_id}
                    onChange={(e) => setForm({ ...form, project_id: e.target.value })}
                    required
                  >
                    <option value="">Select project</option>
                    {projects.map(project => (
                      <option key={project.id} value={project.id}>{project.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned To</label>
                  <select
                    className="form-select"
                    value={form.assigned_to_id || ''}
                    onChange={(e) => setForm({ ...form, assigned_to_id: e.target.value })}
                  >
                    <option value="">Unassigned</option>
                    {users.map(user => (
                      <option key={user.id} value={user.id}>{user.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.due_date || ''}
                    onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.estimated_hours || ''}
                    onChange={(e) => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })}
                    min="0"
                    step="0.5"
                  />
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {editingTask ? 'Update' : 'Create'}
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