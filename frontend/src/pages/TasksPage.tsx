import { useState, useEffect } from 'react'
import { DataTable, Column } from '../components/DataTable'
import { TaskResponse, TaskRequest, TaskListParams, TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS, TaskStatus, TaskPriority, ProjectResponse, TeamMemberResponse } from '../types'
import { get_tasks, create_task, update_task, delete_task, get_projects, get_team_members } from '../api-client'

export function TasksPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([])
  const [projects, setProjects] = useState<ProjectResponse[]>([])
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null)
  const [filters, setFilters] = useState<TaskListParams>({})
  const [createForm, setCreateForm] = useState<TaskRequest>({
    title: '',
    description: null,
    project_id: '',
    assignee_id: null,
    status: 'todo',
    priority: 'medium',
    due_date: null
  })
  const [editForm, setEditForm] = useState<TaskRequest | null>(null)

  useEffect(() => {
    Promise.all([
      loadTasks(),
      loadProjects(),
      loadTeamMembers()
    ])
  }, [])

  useEffect(() => {
    loadTasks()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadTasks = async () => {
    try {
      setLoading(true)
      const response = await get_tasks(filters)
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

  const loadTeamMembers = async () => {
    try {
      const response = await get_team_members()
      setTeamMembers(response.data)
    } catch (err) {
      console.error('Failed to load team members:', err)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newTask = await create_task(createForm)
      setTasks(prev => [...prev, newTask])
      setShowCreateModal(false)
      setCreateForm({
        title: '',
        description: null,
        project_id: '',
        assignee_id: null,
        status: 'todo',
        priority: 'medium',
        due_date: null
      })
      setToast('Task created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingTask || !editForm) return
    try {
      const updatedTask = await update_task(editingTask.id, editForm)
      setTasks(prev => prev.map(t => t.id === editingTask.id ? updatedTask : t))
      setShowEditModal(false)
      setEditingTask(null)
      setEditForm(null)
      setToast('Task updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (task: TaskResponse) => {
    if (!window.confirm(`Are you sure you want to delete "${task.title}"?`)) return
    try {
      await delete_task(task.id)
      setTasks(prev => prev.filter(t => t.id !== task.id))
      setToast('Task deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (task: TaskResponse) => {
    setEditingTask(task)
    setEditForm({
      title: task.title,
      description: task.description,
      project_id: task.project_id,
      assignee_id: task.assignee_id,
      status: task.status,
      priority: task.priority,
      due_date: task.due_date
    })
    setShowEditModal(true)
  }

  const getStatusBadge = (status: TaskStatus) => {
    const classes = {
      todo: 'badge badge-gray',
      in_progress: 'badge badge-blue',
      completed: 'badge badge-green',
      blocked: 'badge badge-red'
    }
    return <span className={classes[status]}>{status.replace('_', ' ')}</span>
  }

  const getPriorityBadge = (priority: TaskPriority) => {
    const classes = {
      low: 'badge badge-gray',
      medium: 'badge badge-yellow',
      high: 'badge badge-orange',
      urgent: 'badge badge-red'
    }
    return <span className={classes[priority]}>{priority}</span>
  }

  const getAssigneeDisplay = (task: TaskResponse) => {
    if (!task.assignee_name) return '-'
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="avatar">
          {task.assignee_avatar ? (
            <img src={task.assignee_avatar} alt={task.assignee_name} style={{ width: '100%', height: '100%', borderRadius: '50%' }} />
          ) : (
            task.assignee_name.split(' ').map(n => n[0]).join('').toUpperCase()
          )}
        </div>
        {task.assignee_name}
      </div>
    )
  }

  const columns: Column<TaskResponse>[] = [
    { 
      key: 'title', 
      header: 'Title',
      render: (_, row) => (
        <div>
          <div className={row.is_overdue ? 'overdue' : ''}>{row.title}</div>
          {row.is_overdue && <small style={{ color: 'var(--danger)' }}>⚠ Overdue</small>}
        </div>
      )
    },
    { key: 'project_name', header: 'Project' },
    { 
      key: 'assignee_name', 
      header: 'Assignee',
      render: (_, row) => getAssigneeDisplay(row)
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => getStatusBadge(value as TaskStatus)
    },
    { 
      key: 'priority', 
      header: 'Priority',
      render: (value) => getPriorityBadge(value as TaskPriority)
    },
    { 
      key: 'due_date', 
      header: 'Due Date',
      render: (value) => value ? new Date(value as string).toLocaleDateString() : '-'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
          <button
            className="btn btn-sm btn-danger"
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
        <h1 className="page-title">Tasks</h1>
        <button
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + New Task
        </button>
      </div>

      <div className="filters">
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
        <select
          className="select"
          multiple
          value={filters.status || []}
          onChange={(e) => {
            const selected = Array.from(e.target.selectedOptions, option => option.value) as TaskStatus[]
            setFilters(prev => ({ ...prev, status: selected.length > 0 ? selected : undefined }))
          }}
        >
          {TASK_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status.replace('_', ' ')}</option>
          ))}
        </select>
        <select
          className="select"
          multiple
          value={filters.priority || []}
          onChange={(e) => {
            const selected = Array.from(e.target.selectedOptions, option => option.value) as TaskPriority[]
            setFilters(prev => ({ ...prev, priority: selected.length > 0 ? selected : undefined }))
          }}
        >
          {TASK_PRIORITY_OPTIONS.map(priority => (
            <option key={priority} value={priority}>{priority}</option>
          ))}
        </select>
        <select
          className="select"
          value={filters.assignee_id || ''}
          onChange={(e) => setFilters(prev => ({ ...prev, assignee_id: e.target.value || undefined }))}
        >
          <option value="">All Assignees</option>
          {teamMembers.map(member => (
            <option key={member.id} value={member.id}>{member.name}</option>
          ))}
        </select>
        <input
          type="text"
          className="input"
          placeholder="Search tasks..."
          value={filters.search || ''}
          onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value || undefined }))}
        />
      </div>

      <DataTable
        data={tasks}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No tasks found"
      />

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Create Task</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.title}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, title: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.description || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value || null }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Project *</label>
                  <select
                    className="form-select"
                    required
                    value={createForm.project_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, project_id: e.target.value }))}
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
                    onChange={(e) => setCreateForm(prev => ({ ...prev, assignee_id: e.target.value || null }))}
                  >
                    <option value="">Unassigned</option>
                    {teamMembers.map(member => (
                      <option key={member.id} value={member.id}>{member.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status *</label>
                  <select
                    className="form-select"
                    required
                    value={createForm.status}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, status: e.target.value as TaskStatus }))}
                  >
                    {TASK_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority *</label>
                  <select
                    className="form-select"
                    required
                    value={createForm.priority}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, priority: e.target.value as TaskPriority }))}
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
                    onChange={(e) => setCreateForm(prev => ({ ...prev, due_date: e.target.value || null }))}
                  />
                </div>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={editForm.title}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, title: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, description: e.target.value || null } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Project *</label>
                  <select
                    className="form-select"
                    required
                    value={editForm.project_id}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, project_id: e.target.value } : null)}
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
                    value={editForm.assignee_id || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, assignee_id: e.target.value || null } : null)}
                  >
                    <option value="">Unassigned</option>
                    {teamMembers.map(member => (
                      <option key={member.id} value={member.id}>{member.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status *</label>
                  <select
                    className="form-select"
                    required
                    value={editForm.status}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, status: e.target.value as TaskStatus } : null)}
                  >
                    {TASK_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority *</label>
                  <select
                    className="form-select"
                    required
                    value={editForm.priority}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, priority: e.target.value as TaskPriority } : null)}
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
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, due_date: e.target.value || null } : null)}
                  />
                </div>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}