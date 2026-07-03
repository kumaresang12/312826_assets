import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_tasks, create_task, update_task, delete_task, get_students } from '../api-client'
import type { TaskResponse, TaskRequest, TasksListParams, StudentResponse } from '../types'
import { TASK_TYPE_OPTIONS, TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types'

export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([])
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [filters, setFilters] = useState<TasksListParams>({
    page: 1,
    page_size: 20
  })
  const [selectedTypes, setSelectedTypes] = useState<string[]>([])
  const [total, setTotal] = useState(0)
  const [form, setForm] = useState<TaskRequest>({
    student_id: '',
    title: '',
    description: '',
    type: 'document_upload',
    due_date: '',
    status: 'pending',
    priority: 'medium'
  })

  useEffect(() => {
    loadTasks()
    loadStudents()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  useEffect(() => {
    setFilters(prev => ({ ...prev, type: selectedTypes.length > 0 ? selectedTypes : undefined, page: 1 }))
  }, [selectedTypes])

  const loadTasks = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await get_tasks(filters)
      setTasks(response.tasks)
      setTotal(response.total)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadStudents = async () => {
    try {
      const response = await get_students({ page_size: 1000 })
      setStudents(response.students)
    } catch (err) {
      console.error('Failed to load students:', err)
    }
  }

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const newTask = await create_task(form)
      setTasks([newTask, ...tasks])
      setShowCreateModal(false)
      setForm({
        student_id: '',
        title: '',
        description: '',
        type: 'document_upload',
        due_date: '',
        status: 'pending',
        priority: 'medium'
      })
      setToast('Task created successfully')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdateTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingTask) return
    setSubmitting(true)
    try {
      const updatedTask = await update_task(editingTask.id, form)
      setTasks(tasks.map(t => t.id === editingTask.id ? updatedTask : t))
      setEditingTask(null)
      setToast('Task updated successfully')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteTask = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return
    try {
      await delete_task(id)
      setTasks(tasks.filter(t => t.id !== id))
      setToast('Task deleted successfully')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const openEditModal = (task: TaskResponse) => {
    setEditingTask(task)
    setForm({
      student_id: task.student_id,
      title: task.title,
      description: task.description || '',
      type: task.type,
      due_date: task.due_date ? task.due_date.slice(0, 16) : '',
      status: task.status,
      priority: task.priority
    })
  }

  const closeModal = () => {
    setShowCreateModal(false)
    setEditingTask(null)
    setForm({
      student_id: '',
      title: '',
      description: '',
      type: 'document_upload',
      due_date: '',
      status: 'pending',
      priority: 'medium'
    })
  }

  const handleTypeToggle = (type: string) => {
    setSelectedTypes(prev => 
      prev.includes(type) 
        ? prev.filter(t => t !== type)
        : [...prev, type]
    )
  }

  const getStudentName = (studentId: string) => {
    const student = students.find(s => s.id === studentId)
    return student ? `${student.first_name} ${student.last_name}` : studentId
  }

  const columns: Column<TaskResponse>[] = [
    { key: 'title', header: 'Title' },
    {
      key: 'student_id',
      header: 'Student',
      render: (value) => getStudentName(String(value))
    },
    { key: 'type', header: 'Type' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{value}</span>
    },
    { key: 'priority', header: 'Priority' },
    {
      key: 'due_date',
      header: 'Due Date',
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
        <div className="actions">
          <button
            className="button button-sm button-secondary"
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
          <button
            className="button button-sm button-danger"
            onClick={() => handleDeleteTask(row.id)}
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
        <p className="page-subtitle">Track and manage student tasks</p>
      </div>

      {error && (
        <div className="error">{error}</div>
      )}

      <div className="filters">
        <select
          className="select"
          value={filters.student_id || ''}
          onChange={(e) => setFilters({ ...filters, student_id: e.target.value || undefined, page: 1 })}
        >
          <option value="">All Students</option>
          {students.map(student => (
            <option key={student.id} value={student.id}>
              {student.first_name} {student.last_name}
            </option>
          ))}
        </select>
        <select
          className="select"
          value={filters.status || ''}
          onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined, page: 1 })}
        >
          <option value="">All Status</option>
          {TASK_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
        <div>
          <label>Task Types:</label>
          {TASK_TYPE_OPTIONS.map(type => (
            <label key={type} style={{ display: 'inline-block', marginLeft: '0.5rem' }}>
              <input
                type="checkbox"
                checked={selectedTypes.includes(type)}
                onChange={() => handleTypeToggle(type)}
              />
              {type}
            </label>
          ))}
        </div>
        <button
          className="button button-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Add Task
        </button>
      </div>

      <div className="card">
        <DataTable
          data={tasks}
          columns={columns}
          loading={loading}
          emptyMessage="No tasks found"
        />
      </div>

      {(showCreateModal || editingTask) && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingTask ? 'Edit Task' : 'Add Task'}
              </h3>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>
            <form onSubmit={editingTask ? handleUpdateTask : handleCreateTask}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Student</label>
                  <select
                    className="form-select"
                    value={form.student_id}
                    onChange={(e) => setForm({ ...form, student_id: e.target.value })}
                    required
                  >
                    <option value="">Select Student</option>
                    {students.map(student => (
                      <option key={student.id} value={student.id}>
                        {student.first_name} {student.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Title</label>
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
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Type</label>
                  <select
                    className="form-select"
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value as any })}
                    required
                  >
                    {TASK_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={form.due_date}
                    onChange={(e) => setForm({ ...form, due_date: e.target.value })}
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
                      <option key={status} value={status}>{status}</option>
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
                    {TASK_PRIORITY_OPTIONS.map(priority => (
                      <option key={priority} value={priority}>{priority}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="button button-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="button button-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : editingTask ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
        </div>
      )}
    </div>
  )
}