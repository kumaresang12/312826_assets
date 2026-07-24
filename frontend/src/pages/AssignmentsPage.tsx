import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { get_assignments, create_assignment, update_assignment, delete_assignment, get_employees, get_training_courses } from '../api-client'
import DataTable from '../components/DataTable'
import type { AssignmentResponse, AssignmentRequest, AssignmentListParams, EmployeeResponse, TrainingCourseResponse } from '../types'
import { ASSIGNMENT_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types'

export default function AssignmentsPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [assignments, setAssignments] = useState<AssignmentResponse[]>([])
  const [employees, setEmployees] = useState<EmployeeResponse[]>([])
  const [courses, setCourses] = useState<TrainingCourseResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<AssignmentListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingAssignment, setEditingAssignment] = useState<AssignmentResponse | null>(null)
  const [form, setForm] = useState<AssignmentRequest>({
    employee_id: '',
    course_id: '',
    due_date: '',
    priority: 'MEDIUM'
  })
  const [priorityDropdown, setPriorityDropdown] = useState<string | null>(null)
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    filters: true,
    advanced: false
  })

  const loadData = async (params: AssignmentListParams) => {
    try {
      setLoading(true)
      setError(null)
      const response = await get_assignments(params)
      setAssignments(response.items)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadEmployees = async () => {
    try {
      const response = await get_employees()
      setEmployees(response.items)
    } catch (e) {
      console.error('Failed to load employees:', e)
    }
  }

  const loadCourses = async () => {
    try {
      const response = await get_training_courses()
      setCourses(response.items)
    } catch (e) {
      console.error('Failed to load courses:', e)
    }
  }

  useEffect(() => {
    const statusParam = searchParams.get('status')
    if (statusParam) {
      setFilters({ ...filters, status: [statusParam as any] })
    }
    loadData(filters)
    loadEmployees()
    loadCourses()
  }, [])

  useEffect(() => {
    loadData(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newAssignment = await create_assignment(form)
      setAssignments([...assignments, newAssignment])
      setShowCreateModal(false)
      setForm({
        employee_id: '',
        course_id: '',
        due_date: '',
        priority: 'MEDIUM'
      })
      setToast('Assignment created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEdit = (assignment: AssignmentResponse) => {
    setEditingAssignment(assignment)
    setForm({
      employee_id: assignment.employee_id,
      course_id: assignment.course_id,
      due_date: assignment.due_date,
      assigned_by: assignment.assigned_by,
      notes: assignment.notes,
      priority: assignment.priority
    })
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingAssignment) return
    try {
      const updatedAssignment = await update_assignment(editingAssignment.id, form)
      setAssignments(assignments.map(a => a.id === editingAssignment.id ? updatedAssignment : a))
      setEditingAssignment(null)
      setToast('Assignment updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this assignment?')) return
    try {
      await delete_assignment(id)
      setAssignments(assignments.filter(a => a.id !== id))
      setToast('Assignment deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handlePriorityUpdate = async (assignment: AssignmentResponse, newPriority: string) => {
    try {
      const updatedAssignment = await update_assignment(assignment.id, {
        ...assignment,
        priority: newPriority as any
      })
      setAssignments(assignments.map(a => a.id === assignment.id ? updatedAssignment : a))
      setPriorityDropdown(null)
      setToast('Priority updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleRefresh = () => {
    loadData(filters)
  }

  const handleStatusFilterChange = (status: string, checked: boolean) => {
    const current = filters.status || []
    const updated = checked
      ? [...current, status as any]
      : current.filter(s => s !== status)
    setFilters({ ...filters, status: updated.length > 0 ? updated : undefined })
  }

  const getEmployeeName = (employeeId: string) => {
    const employee = employees.find(e => e.id === employeeId)
    return employee ? `${employee.first_name} ${employee.last_name}` : employeeId
  }

  const getCourseName = (courseId: string) => {
    const course = courses.find(c => c.id === courseId)
    return course ? course.name : courseId
  }

  const columns = [
    {
      key: 'assignment_number' as keyof AssignmentResponse,
      header: 'Assignment Number',
      render: (value: AssignmentResponse[keyof AssignmentResponse], row: AssignmentResponse) => (
        <a
          href="#"
          onClick={e => {
            e.preventDefault()
            navigate(`/assignments/${row.id}`)
          }}
          style={{ color: 'var(--primary-600)', textDecoration: 'underline' }}
        >
          {String(value)}
        </a>
      )
    },
    {
      key: 'employee_id' as keyof AssignmentResponse,
      header: 'Employee',
      render: (value: AssignmentResponse[keyof AssignmentResponse]) => getEmployeeName(String(value))
    },
    {
      key: 'course_id' as keyof AssignmentResponse,
      header: 'Course',
      render: (value: AssignmentResponse[keyof AssignmentResponse]) => getCourseName(String(value))
    },
    {
      key: 'due_date' as keyof AssignmentResponse,
      header: 'Due Date',
      render: (value: AssignmentResponse[keyof AssignmentResponse], row: AssignmentResponse) => (
        <span>
          {String(value)}
          {row.is_overdue && <span className="overdue-icon">⚠</span>}
        </span>
      )
    },
    {
      key: 'status' as keyof AssignmentResponse,
      header: 'Status',
      render: (value: AssignmentResponse[keyof AssignmentResponse]) => (
        <span className={`pill pill-${String(value).toLowerCase().replace('_', '-')}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'priority' as keyof AssignmentResponse,
      header: 'Priority',
      render: (value: AssignmentResponse[keyof AssignmentResponse], row: AssignmentResponse) => (
        <div className="actions-dropdown">
          <span
            className={`pill pill-${String(value).toLowerCase()}`}
            onClick={() => setPriorityDropdown(priorityDropdown === row.id ? null : row.id)}
          >
            {String(value)}
          </span>
          {priorityDropdown === row.id && (
            <div className="dropdown-content">
              {PRIORITY_OPTIONS.map(priority => (
                <button
                  key={priority}
                  className="dropdown-item"
                  onClick={() => handlePriorityUpdate(row, priority)}
                >
                  {priority}
                </button>
              ))}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'is_overdue' as keyof AssignmentResponse,
      header: 'Overdue',
      render: (value: AssignmentResponse[keyof AssignmentResponse]) => String(value) === 'true' ? '✓' : ''
    },
    {
      key: 'id' as keyof AssignmentResponse,
      header: 'Actions',
      render: (value: AssignmentResponse[keyof AssignmentResponse], row: AssignmentResponse) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/assignments/${row.id}`)}>
            Details
          </button>
          <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-secondary" onClick={() => handleDelete(row.id)}>
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      
      <div className="card">
        <div className="collapsible-header" onClick={() => setOpenSections({ ...openSections, filters: !openSections.filters })}>
          <h2 className="collapsible-title">Assignment Filters</h2>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button className="btn btn-secondary btn-sm" onClick={handleRefresh}>
              Refresh
            </button>
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
              + Add Assignment
            </button>
            <span className={`chevron ${openSections.filters ? 'open' : ''}`}>▼</span>
          </div>
        </div>
        {openSections.filters && (
          <div className="card-body">
            <div className="filters">
              <div className="filter-group">
                <label className="filter-label">Employee</label>
                <select
                  className="select"
                  value={filters.employee_id || ''}
                  onChange={e => setFilters({ ...filters, employee_id: e.target.value || undefined })}
                >
                  <option value="">All Employees</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.first_name} {emp.last_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="filter-group">
                <label className="filter-label">Course</label>
                <select
                  className="select"
                  value={filters.course_id || ''}
                  onChange={e => setFilters({ ...filters, course_id: e.target.value || undefined })}
                >
                  <option value="">All Courses</option>
                  {courses.map(course => (
                    <option key={course.id} value={course.id}>
                      {course.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="filter-group">
                <label className="filter-label">Status</label>
                <div className="checkbox-group">
                  {ASSIGNMENT_STATUS_OPTIONS.map(status => (
                    <div key={status} className="checkbox-item">
                      <input
                        type="checkbox"
                        className="checkbox"
                        id={`status-${status}`}
                        checked={filters.status?.includes(status) || false}
                        onChange={e => handleStatusFilterChange(status, e.target.checked)}
                      />
                      <label htmlFor={`status-${status}`}>{status}</label>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="collapsible-header" onClick={() => setOpenSections({ ...openSections, advanced: !openSections.advanced })}>
          <h3 className="collapsible-title">Advanced Filters</h3>
          <span className={`chevron ${openSections.advanced ? 'open' : ''}`}>▼</span>
        </div>
        {openSections.advanced && (
          <div className="card-body">
            <div className="filters">
              <div className="filter-group">
                <label className="filter-label">Due Date From</label>
                <input
                  type="date"
                  className="input"
                  value={filters.due_date_from || ''}
                  onChange={e => setFilters({ ...filters, due_date_from: e.target.value || undefined })}
                />
              </div>
              <div className="filter-group">
                <label className="filter-label">Due Date To</label>
                <input
                  type="date"
                  className="input"
                  value={filters.due_date_to || ''}
                  onChange={e => setFilters({ ...filters, due_date_to: e.target.value || undefined })}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Training Assignments</h2>
        </div>
        <div className="card-body">
          {loading ? (
            <div className="loading">Loading assignments...</div>
          ) : error ? (
            <div className="error">Error: {error}</div>
          ) : (
            <DataTable data={assignments} columns={columns} />
          )}
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Create Assignment</h3>
              <button className="close-btn" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label">Employee *</label>
                <select
                  className="select"
                  required
                  value={form.employee_id}
                  onChange={e => setForm({ ...form, employee_id: e.target.value })}
                >
                  <option value="">Select Employee</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.first_name} {emp.last_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Course *</label>
                <select
                  className="select"
                  required
                  value={form.course_id}
                  onChange={e => setForm({ ...form, course_id: e.target.value })}
                >
                  <option value="">Select Course</option>
                  {courses.map(course => (
                    <option key={course.id} value={course.id}>
                      {course.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date *</label>
                <input
                  type="date"
                  className="input"
                  required
                  value={form.due_date}
                  onChange={e => setForm({ ...form, due_date: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned By</label>
                <input
                  type="text"
                  className="input"
                  value={form.assigned_by || ''}
                  onChange={e => setForm({ ...form, assigned_by: e.target.value || undefined })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="input"
                  value={form.notes || ''}
                  onChange={e => setForm({ ...form, notes: e.target.value || undefined })}
                  rows={3}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Priority *</label>
                <select
                  className="select"
                  required
                  value={form.priority}
                  onChange={e => setForm({ ...form, priority: e.target.value as any })}
                >
                  {PRIORITY_OPTIONS.map(priority => (
                    <option key={priority} value={priority}>{priority}</option>
                  ))}
                </select>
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

      {editingAssignment && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Assignment</h3>
              <button className="close-btn" onClick={() => setEditingAssignment(null)}>×</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="form-group">
                <label className="form-label">Employee *</label>
                <select
                  className="select"
                  required
                  value={form.employee_id}
                  onChange={e => setForm({ ...form, employee_id: e.target.value })}
                >
                  <option value="">Select Employee</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.first_name} {emp.last_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Course *</label>
                <select
                  className="select"
                  required
                  value={form.course_id}
                  onChange={e => setForm({ ...form, course_id: e.target.value })}
                >
                  <option value="">Select Course</option>
                  {courses.map(course => (
                    <option key={course.id} value={course.id}>
                      {course.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date *</label>
                <input
                  type="date"
                  className="input"
                  required
                  value={form.due_date}
                  onChange={e => setForm({ ...form, due_date: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned By</label>
                <input
                  type="text"
                  className="input"
                  value={form.assigned_by || ''}
                  onChange={e => setForm({ ...form, assigned_by: e.target.value || undefined })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="input"
                  value={form.notes || ''}
                  onChange={e => setForm({ ...form, notes: e.target.value || undefined })}
                  rows={3}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Priority *</label>
                <select
                  className="select"
                  required
                  value={form.priority}
                  onChange={e => setForm({ ...form, priority: e.target.value as any })}
                >
                  {PRIORITY_OPTIONS.map(priority => (
                    <option key={priority} value={priority}>{priority}</option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingAssignment(null)}>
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
    </div>
  )
}