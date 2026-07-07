import { useState, useEffect } from 'react'
import { DataTable, type Column } from '../components/DataTable'
import { get_tasks, get_employees, create_task, update_task, delete_task } from '../api-client'
import { TASK_CATEGORY_OPTIONS, TASK_PRIORITY_OPTIONS, TASK_STATUS_OPTIONS } from '../types'
import type { Task, TaskListParams, CreateTaskRequest, UpdateTaskRequest, Employee } from '../types'

export function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [createForm, setCreateForm] = useState<CreateTaskRequest>({
    employee_id: '',
    title: '',
    description: '',
    category: 'hr',
    priority: 'medium',
    assigned_to: null,
    due_date: ''
  })
  const [editForm, setEditForm] = useState<UpdateTaskRequest | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const [filters, setFilters] = useState<TaskListParams>({
    employee_id: '',
    assigned_to: '',
    status: [],
    category: [],
  })

  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    assignments: true,
    status: false,
    categories: false,
    dates: false
  })

  const loadTasks = async (params: TaskListParams = filters) => {
    try {
      setLoading(true)
      const response = await get_tasks(params)
      setTasks(response.data)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadEmployees = async () => {
    try {
      const response = await get_employees()
      setEmployees(response.data)
    } catch (e) {
      console.error('Failed to load employees:', e)
    }
  }

  useEffect(() => {
    loadTasks()
    loadEmployees()
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadTasks(filters)
    }, 300)
    
    return () => clearTimeout(timer)
  }, [filters])

  const getEmployeeName = (employeeId: string) => {
    const employee = employees.find(e => e.id === employeeId)
    return employee ? `${employee.first_name} ${employee.last_name}` : employeeId
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newTask = await create_task(createForm)
      setTasks(prev => [newTask, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        employee_id: '',
        title: '',
        description: '',
        category: 'hr',
        priority: 'medium',
        assigned_to: null,
        due_date: ''
      })
      setToast('Task created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTask || !editForm) return
    
    try {
      const updatedTask = await update_task(selectedTask.id, editForm)
      setTasks(prev => prev.map(task => task.id === updatedTask.id ? updatedTask : task))
      setShowEditModal(false)
      setSelectedTask(null)
      setEditForm(null)
      setToast('Task updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleDelete = async (task: Task) => {
    if (!window.confirm(`Delete task "${task.title}"?`)) return
    
    try {
      await delete_task(task.id)
      setTasks(prev => prev.filter(t => t.id !== task.id))
      setToast('Task deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleStatusChange = async (task: Task, newStatus: string) => {
    try {
      const updated = await update_task(task.id, { status: newStatus as Task['status'] })
      setTasks(prev => prev.map(t => t.id === updated.id ? updated : t))
      setToast('Status updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handlePriorityChange = async (task: Task, newPriority: string) => {
    try {
      const updated = await update_task(task.id, { priority: newPriority as Task['priority'] })
      setTasks(prev => prev.map(t => t.id === updated.id ? updated : t))
      setToast('Priority updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleCompleteTask = async (task: Task) => {
    try {
      const updated = await update_task(task.id, { status: 'completed' })
      setTasks(prev => prev.map(t => t.id === updated.id ? updated : t))
      setToast('Task completed successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openEditModal = (task: Task) => {
    setSelectedTask(task)
    setEditForm({
      title: task.title,
      description: task.description,
      category: task.category,
      priority: task.priority,
      status: task.status,
      assigned_to: task.assigned_to,
      due_date: task.due_date,
      completion_notes: task.completion_notes
    })
    setShowEditModal(true)
  }

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }))
  }

  const handleStatusCheckboxChange = (status: string, checked: boolean) => {
    setFilters(prev => ({
      ...prev,
      status: checked 
        ? [...(prev.status || []), status]
        : (prev.status || []).filter(s => s !== status)
    }))
  }

  const handleCategoryCheckboxChange = (category: string, checked: boolean) => {
    setFilters(prev => ({
      ...prev,
      category: checked 
        ? [...(prev.category || []), category]
        : (prev.category || []).filter(c => c !== category)
    }))
  }

  const columns: Column<Task>[] = [
    { key: 'title', header: 'Title' },
    {
      key: 'employee_id',
      header: 'Employee',
      render: (value) => getEmployeeName(String(value))
    },
    {
      key: 'category',
      header: 'Category',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (_, row) => (
        <select
          value={row.priority}
          onChange={(e) => handlePriorityChange(row, e.target.value)}
          className={`status-pill priority-${row.priority}`}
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
      render: (_, row) => (
        <select
          value={row.status}
          onChange={(e) => handleStatusChange(row, e.target.value)}
          className={`status-pill status-${row.status}`}
        >
          {TASK_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    {
      key: 'assigned_to',
      header: 'Assigned To',
      render: (value) => value ? getEmployeeName(String(value)) : 'Unassigned'
    },
    { key: 'due_date', header: 'Due Date' },
    {
      key: 'is_overdue',
      header: 'Overdue',
      render: (value) => value ? '⚠️' : ''
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          {row.status !== 'completed' && (
            <button className="icon-btn" onClick={() => handleCompleteTask(row)}>
              ✅
            </button>
          )}
          <button className="icon-btn" onClick={() => openEditModal(row)}>
            ✏️
          </button>
          <button className="icon-btn" onClick={() => handleDelete(row)}>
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
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Task
        </button>
      </div>

      <div className="filters">
        <div>
          <button
            type="button"
            onClick={() => toggleSection('assignments')}
            className="btn btn-secondary"
          >
            Assignments {openSections.assignments ? '▲' : '▼'}
          </button>
          {openSections.assignments && (
            <div style={{ marginTop: '1rem', display: 'flex', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Employee</label>
                <select
                  className="form-select"
                  value={filters.employee_id || ''}
                  onChange={(e) => setFilters(prev => ({ ...prev, employee_id: e.target.value }))}
                >
                  <option value="">All Employees</option>
                  {employees.map(employee => (
                    <option key={employee.id} value={employee.id}>
                      {employee.first_name} {employee.last_name}
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <select
                  className="form-select"
                  value={filters.assigned_to || ''}
                  onChange={(e) => setFilters(prev => ({ ...prev, assigned_to: e.target.value }))}
                >
                  <option value="">All Assignees</option>
                  {employees.map(employee => (
                    <option key={employee.id} value={employee.id}>
                      {employee.first_name} {employee.last_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        <div>
          <button
            type="button"
            onClick={() => toggleSection('status')}
            className="btn btn-secondary"
          >
            Status {openSections.status ? '▲' : '▼'}
          </button>
          {openSections.status && (
            <div className="checkboxes" style={{ marginTop: '1rem' }}>
              {TASK_STATUS_OPTIONS.map(status => (
                <div key={status} className="checkbox-item">
                  <input
                    type="checkbox"
                    id={`status-${status}`}
                    checked={(filters.status || []).includes(status)}
                    onChange={(e) => handleStatusCheckboxChange(status, e.target.checked)}
                  />
                  <label htmlFor={`status-${status}`}>{status}</label>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <button
            type="button"
            onClick={() => toggleSection('categories')}
            className="btn btn-secondary"
          >
            Categories {openSections.categories ? '▲' : '▼'}
          </button>
          {openSections.categories && (
            <div className="checkboxes" style={{ marginTop: '1rem' }}>
              {TASK_CATEGORY_OPTIONS.map(category => (
                <div key={category} className="checkbox-item">
                  <input
                    type="checkbox"
                    id={`category-${category}`}
                    checked={(filters.category || []).includes(category)}
                    onChange={(e) => handleCategoryCheckboxChange(category, e.target.checked)}
                  />
                  <label htmlFor={`category-${category}`}>{category}</label>
                </div>
              ))}
            </div>
          )}
        </div>
        
        <button className="refresh-btn" onClick={() => loadTasks(filters)}>
          🔄 Refresh
        </button>
      </div>

      {error && (
        <div className="card">
          <p>Error: {error}</p>
        </div>
      )}

      <DataTable
        data={tasks}
        columns={columns}
        loading={loading}
        emptyMessage="No tasks found"
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Add Task</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Employee *</label>
                    <select
                      className="form-select"
                      required
                      value={createForm.employee_id}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, employee_id: e.target.value }))}
                    >
                      <option value="">Select Employee</option>
                      {employees.map(employee => (
                        <option key={employee.id} value={employee.id}>
                          {employee.first_name} {employee.last_name}
                        </option>
                      ))}
                    </select>
                  </div>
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
                      className="form-input"
                      rows={3}
                      value={createForm.description}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                    />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Category *</label>
                      <select
                        className="form-select"
                        required
                        value={createForm.category}
                        onChange={(e) => setCreateForm(prev => ({ ...prev, category: e.target.value as Task['category'] }))}
                      >
                        {TASK_CATEGORY_OPTIONS.map(category => (
                          <option key={category} value={category}>{category}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Priority *</label>
                      <select
                        className="form-select"
                        required
                        value={createForm.priority}
                        onChange={(e) => setCreateForm(prev => ({ ...prev, priority: e.target.value as Task['priority'] }))}
                      >
                        {TASK_PRIORITY_OPTIONS.map(priority => (
                          <option key={priority} value={priority}>{priority}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Assigned To</label>
                    <select
                      className="form-select"
                      value={createForm.assigned_to || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, assigned_to: e.target.value || null }))}
                    >
                      <option value="">Unassigned</option>
                      {employees.map(employee => (
                        <option key={employee.id} value={employee.id}>
                          {employee.first_name} {employee.last_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Due Date *</label>
                    <input
                      type="date"
                      className="form-input"
                      required
                      value={createForm.due_date}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, due_date: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && selectedTask && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Title</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.title || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, title: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-input"
                      rows={3}
                      value={editForm.description || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, description: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Category</label>
                      <select
                        className="form-select"
                        value={editForm.category || ''}
                        onChange={(e) => setEditForm(prev => prev ? { ...prev, category: e.target.value as Task['category'] } : null)}
                      >
                        {TASK_CATEGORY_OPTIONS.map(category => (
                          <option key={category} value={category}>{category}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Priority</label>
                      <select
                        className="form-select"
                        value={editForm.priority || ''}
                        onChange={(e) => setEditForm(prev => prev ? { ...prev, priority: e.target.value as Task['priority'] } : null)}
                      >
                        {TASK_PRIORITY_OPTIONS.map(priority => (
                          <option key={priority} value={priority}>{priority}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={editForm.status || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, status: e.target.value as Task['status'] } : null)}
                    >
                      {TASK_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Assigned To</label>
                    <select
                      className="form-select"
                      value={editForm.assigned_to || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, assigned_to: e.target.value || null } : null)}
                    >
                      <option value="">Unassigned</option>
                      {employees.map(employee => (
                        <option key={employee.id} value={employee.id}>
                          {employee.first_name} {employee.last_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Due Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={editForm.due_date || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, due_date: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Completion Notes</label>
                    <textarea
                      className="form-input"
                      rows={3}
                      value={editForm.completion_notes || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, completion_notes: e.target.value } : null)}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  )
}