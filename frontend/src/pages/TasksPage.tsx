import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { Task, Project, Component, CreateTaskRequest, UpdateTaskRequest, TaskListParams, TASK_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types'
import { get_tasks, create_task, update_task, delete_task, get_projects, get_components } from '../api-client'

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [components, setComponents] = useState<Component[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [filters, setFilters] = useState<TaskListParams>({})
  const [createForm, setCreateForm] = useState<CreateTaskRequest>({
    project_id: '',
    title: ''
  })
  const [editForm, setEditForm] = useState<UpdateTaskRequest>({})
  const [activeDropdown, setActiveDropdown] = useState<{ id: string; type: 'status' | 'priority' } | null>(null)

  useEffect(() => {
    loadProjects()
    loadComponents()
    loadTasks()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadProjects = async () => {
    try {
      const data = await get_projects()
      setProjects(data)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const loadComponents = async () => {
    try {
      const data = await get_components()
      setComponents(data)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const loadTasks = async () => {
    try {
      setLoading(true)
      const data = await get_tasks(filters)
      setTasks(data)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newTask = await create_task(createForm)
      setTasks([...tasks, newTask])
      setShowCreateModal(false)
      setCreateForm({ project_id: '', title: '' })
      setToast('Task created successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingTask) return
    try {
      const updated = await update_task(editingTask.id, editForm)
      setTasks(tasks.map(t => t.id === updated.id ? updated : t))
      setEditingTask(null)
      setEditForm({})
      setToast('Task updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return
    try {
      await delete_task(id)
      setTasks(tasks.filter(t => t.id !== id))
      setToast('Task deleted successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleStatusUpdate = async (id: string, status: string) => {
    try {
      const updated = await update_task(id, { status: status as any })
      setTasks(tasks.map(t => t.id === updated.id ? updated : t))
      setActiveDropdown(null)
      setToast('Task status updated')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handlePriorityUpdate = async (id: string, priority: string | null) => {
    try {
      const updated = await update_task(id, { priority: priority as any })
      setTasks(tasks.map(t => t.id === updated.id ? updated : t))
      setActiveDropdown(null)
      setToast('Task priority updated')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const openEditModal = (task: Task) => {
    setEditingTask(task)
    setEditForm({
      component_id: task.component_id,
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      assignee: task.assignee,
      due_date: task.due_date,
      estimated_hours: task.estimated_hours,
      actual_hours: task.actual_hours
    })
  }

  const getProjectName = (projectId: string) => {
    const project = projects.find(p => p.id === projectId)
    return project ? project.name : 'Unknown Project'
  }

  const getComponentName = (componentId: string | null) => {
    if (!componentId) return 'No component'
    const component = components.find(c => c.id === componentId)
    return component ? component.name : 'Unknown Component'
  }

  const getProjectComponents = (projectId: string) => {
    return components.filter(c => c.project_id === projectId)
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Not set'
    return new Date(dateString).toLocaleDateString()
  }

  const columns: Column<Task>[] = [
    { key: 'title', header: 'Title' },
    {
      key: 'project_id',
      header: 'Project',
      render: (_, task) => getProjectName(task.project_id)
    },
    {
      key: 'component_id',
      header: 'Component',
      render: (_, task) => getComponentName(task.component_id)
    },
    {
      key: 'status',
      header: 'Status',
      render: (_, task) => (
        <div className="dropdown">
          <button
            className={`status-pill status-${task.status}`}
            onClick={() => setActiveDropdown(
              activeDropdown?.id === task.id && activeDropdown?.type === 'status'
                ? null
                : { id: task.id, type: 'status' }
            )}
          >
            {task.status.replace('_', ' ')}
          </button>
          {activeDropdown?.id === task.id && activeDropdown?.type === 'status' && (
            <div className="dropdown-menu">
              {TASK_STATUS_OPTIONS.map(status => (
                <button
                  key={status}
                  className="dropdown-item"
                  onClick={() => handleStatusUpdate(task.id, status)}
                >
                  {status.replace('_', ' ')}
                </button>
              ))}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (_, task) => (
        <div className="dropdown">
          <button
            className={`status-pill ${task.priority ? `priority-${task.priority}` : 'status-pending'}`}
            onClick={() => setActiveDropdown(
              activeDropdown?.id === task.id && activeDropdown?.type === 'priority'
                ? null
                : { id: task.id, type: 'priority' }
            )}
          >
            {task.priority || 'None'}
          </button>
          {activeDropdown?.id === task.id && activeDropdown?.type === 'priority' && (
            <div className="dropdown-menu">
              <button
                className="dropdown-item"
                onClick={() => handlePriorityUpdate(task.id, null)}
              >
                None
              </button>
              {PRIORITY_OPTIONS.map(priority => (
                <button
                  key={priority}
                  className="dropdown-item"
                  onClick={() => handlePriorityUpdate(task.id, priority)}
                >
                  {priority}
                </button>
              ))}
            </div>
          )}
        </div>
      )
    },
    { key: 'assignee', header: 'Assignee', render: (value) => value || 'Unassigned' },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (value) => formatDate(value as string | null)
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, task) => (
        <div className="table-actions">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(task)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(task.id)}>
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
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Project</label>
          <select
            className="filter-select"
            value={filters.project_id || ''}
            onChange={(e) => setFilters({ ...filters, project_id: e.target.value || undefined })}
          >
            <option value="">All projects</option>
            {projects.map(project => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
          >
            <option value="">All statuses</option>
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
            onChange={(e) => setFilters({ ...filters, assignee: e.target.value || undefined })}
          />
        </div>
      </div>

      <div className="actions-bar">
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Task
        </button>
        <button className="btn btn-secondary" onClick={loadTasks}>
          Refresh
        </button>
      </div>

      <DataTable
        data={tasks}
        columns={columns}
        loading={loading}
        emptyMessage="No tasks found."
      />

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Create Task</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Project *</label>
                  <select
                    className="form-select"
                    value={createForm.project_id}
                    onChange={(e) => setCreateForm({ ...createForm, project_id: e.target.value })}
                    required
                  >
                    <option value="">Select project</option>
                    {projects.map(project => (
                      <option key={project.id} value={project.id}>
                        {project.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Component</label>
                  <select
                    className="form-select"
                    value={createForm.component_id || ''}
                    onChange={(e) => setCreateForm({ ...createForm, component_id: e.target.value || null })}
                  >
                    <option value="">No component</option>
                    {getProjectComponents(createForm.project_id).map(component => (
                      <option key={component.id} value={component.id}>
                        {component.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Title *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.title}
                    onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.description || ''}
                    onChange={(e) => setCreateForm({ ...createForm, description: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={createForm.priority || ''}
                    onChange={(e) => setCreateForm({ ...createForm, priority: e.target.value as any || null })}
                  >
                    <option value="">No priority</option>
                    {PRIORITY_OPTIONS.map(priority => (
                      <option key={priority} value={priority}>{priority}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.assignee || ''}
                    onChange={(e) => setCreateForm({ ...createForm, assignee: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.due_date || ''}
                    onChange={(e) => setCreateForm({ ...createForm, due_date: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input
                    type="number"
                    className="form-input"
                    value={createForm.estimated_hours || ''}
                    onChange={(e) => setCreateForm({ ...createForm, estimated_hours: e.target.value ? Number(e.target.value) : null })}
                    min="0"
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingTask && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Task</h3>
              <button className="modal-close" onClick={() => setEditingTask(null)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Component</label>
                  <select
                    className="form-select"
                    value={editForm.component_id || ''}
                    onChange={(e) => setEditForm({ ...editForm, component_id: e.target.value || null })}
                  >
                    <option value="">No component</option>
                    {getProjectComponents(editingTask.project_id).map(component => (
                      <option key={component.id} value={component.id}>
                        {component.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Title</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.title || ''}
                    onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                  >
                    <option value="">Select status</option>
                    {TASK_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>
                        {status.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={editForm.priority || ''}
                    onChange={(e) => setEditForm({ ...editForm, priority: e.target.value as any || null })}
                  >
                    <option value="">No priority</option>
                    {PRIORITY_OPTIONS.map(priority => (
                      <option key={priority} value={priority}>{priority}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.assignee || ''}
                    onChange={(e) => setEditForm({ ...editForm, assignee: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.due_date || ''}
                    onChange={(e) => setEditForm({ ...editForm, due_date: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input
                    type="number"
                    className="form-input"
                    value={editForm.estimated_hours || ''}
                    onChange={(e) => setEditForm({ ...editForm, estimated_hours: e.target.value ? Number(e.target.value) : null })}
                    min="0"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Actual Hours</label>
                  <input
                    type="number"
                    className="form-input"
                    value={editForm.actual_hours || ''}
                    onChange={(e) => setEditForm({ ...editForm, actual_hours: e.target.value ? Number(e.target.value) : null })}
                    min="0"
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingTask(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Update</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('error') ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}