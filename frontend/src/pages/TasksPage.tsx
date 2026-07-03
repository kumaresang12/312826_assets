import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_tasks, create_task, update_task, delete_task, get_students } from '../api-client'
import type { TaskResponse, TaskListParams, TaskCreateRequest, TaskUpdateRequest, StudentResponse } from '../types'
import { TASK_STATUS_OPTIONS, TASK_CATEGORY_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types'

export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([])
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<TaskListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null)
  const [createForm, setCreateForm] = useState<TaskCreateRequest>({
    student_id: '',
    title: '',
    description: '',
    category: 'enrollment',
    priority: 'medium',
    due_date: ''
  })
  const [editForm, setEditForm] = useState<TaskUpdateRequest>({})
  const [submitting, setSubmitting] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)

  const loadTasks = async (params: TaskListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_tasks(params)
      setTasks(response.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadStudents = async () => {
    try {
      const response = await get_students()
      setStudents(response.items)
    } catch (err) {
      console.error('Failed to load students:', err)
    }
  }

  useEffect(() => {
    loadTasks(filters)
  }, [filters])

  useEffect(() => {
    loadStudents()
  }, [])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const newTask = await create_task(createForm)
      setTasks(prev => [newTask, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        student_id: '',
        title: '',
        description: '',
        category: 'enrollment',
        priority: 'medium',
        due_date: ''
      })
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

  const handleEdit = (task: TaskResponse) => {
    setEditingTask(task)
    setEditForm({
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      due_date: task.due_date,
      completion_notes: task.completion_notes
    })
    setShowEditModal(true)
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return
    setDeleting(id)
    try {
      await delete_task(id)
      setTasks(prev => prev.filter(t => t.id !== id))
      setToast('Task deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setDeleting(null)
    }
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString()
  }

  const renderStatus = (status: string, isOverdue: boolean) => {
    const className = isOverdue ? 'status-badge status-blocked' : `status-badge status-${status}`
    return (
      <span className={className}>
        {isOverdue ? 'overdue' : status.replace('_', ' ')}
      </span>
    )
  }

  const renderPriority = (priority: string) => {
    return (
      <span className={`priority-badge priority-${priority}`}>
        {priority}
      </span>
    )
  }

  const getStudentName = (studentId: string) => {
    const student = students.find(s => s.id === studentId)
    return student ? `${student.first_name} ${student.last_name}` : studentId
  }

  const columns: Column<TaskResponse>[] = [
    { key: 'title', header: 'Title' },
    { 
      key: 'category', 
      header: 'Category',
      render: (value) => String(value).replace('_', ' ')
    },
    { 
      key: 'priority', 
      header: 'Priority',
      render: (value) => renderPriority(String(value))
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value, row) => renderStatus(String(value), row.is_overdue)
    },
    { 
      key: 'due_date', 
      header: 'Due Date',
      render: (value) => formatDate(String(value))
    },
    { 
      key: 'student_id', 
      header: 'Student',
      render: (value) => getStudentName(String(value))
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button 
            className="btn btn-secondary btn-sm"
            onClick={() => handleEdit(row)}
          >
            Edit
          </button>
          <button 
            className="btn btn-secondary btn-sm"
            onClick={() => handleDelete(row.id)}
            disabled={deleting === row.id}
          >
            {deleting === row.id ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <p className="page-description">Manage onboarding tasks and assignments</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <div className="filters-row">
          <div className="filter-group">
            <label className="filter-label">Student</label>
            <select
              className="filter-select"
              value={filters.student_id || ''}
              onChange={(e) => setFilters(prev => ({ 
                ...prev, 
                student_id: e.target.value || undefined 
              }))}
            >
              <option value="">All Students</option>
              {students.map(student => (
                <option key={student.id} value={student.id}>
                  {student.first_name} {student.last_name}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="filter-select"
              value={filters.status || ''}
              onChange={(e) => setFilters(prev => ({ 
                ...prev, 
                status: e.target.value ? e.target.value as any : undefined 
              }))}
            >
              <option value="">All Statuses</option>
              {TASK_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Category</label>
            <select
              className="filter-select"
              multiple
              value={filters.category || []}
              onChange={(e) => {
                const values = Array.from(e.target.selectedOptions, option => option.value as any)
                setFilters(prev => ({ ...prev, category: values.length ? values : undefined }))
              }}
            >
              {TASK_CATEGORY_OPTIONS.map(category => (
                <option key={category} value={category}>{category.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => loadTasks(filters)}
          >
            Refresh
          </button>
        </div>
      </div>

      <DataTable
        data={tasks}
        columns={columns}
        title="Tasks"
        loading={loading}
        actions={
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + Add Task
          </button>
        }
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Task</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Student *</label>
                  <select
                    className="form-select"
                    value={createForm.student_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, student_id: e.target.value }))}
                    required
                  >
                    <option value="">Select student</option>
                    {students.map(student => (
                      <option key={student.id} value={student.id}>
                        {student.first_name} {student.last_name}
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
                    onChange={(e) => setCreateForm(prev => ({ ...prev, title: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.description}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select
                    className="form-select"
                    value={createForm.category}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, category: e.target.value as any }))}
                    required
                  >
                    {TASK_CATEGORY_OPTIONS.map(category => (
                      <option key={category} value={category}>{category.replace('_', ' ')}</option>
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
                  <label className="form-label">Due Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.due_date}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, due_date: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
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
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.title || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, title: e.target.value }))}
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
                    onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    <option value="">Select status</option>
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
                    onChange={(e) => setEditForm(prev => ({ ...prev, priority: e.target.value as any }))}
                  >
                    <option value="">Select priority</option>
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
                    onChange={(e) => setEditForm(prev => ({ ...prev, due_date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Completion Notes</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.completion_notes || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, completion_notes: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowEditModal(false)}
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
        <div className="toast" onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  )
}