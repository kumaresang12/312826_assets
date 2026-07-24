import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_assignment, update_assignment, get_employees, get_training_courses } from '../api-client'
import type { AssignmentResponse, AssignmentRequest, EmployeeResponse, TrainingCourseResponse } from '../types'
import { PRIORITY_OPTIONS } from '../types'

export default function AssignmentDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [assignment, setAssignment] = useState<AssignmentResponse | null>(null)
  const [employees, setEmployees] = useState<EmployeeResponse[]>([])
  const [courses, setCourses] = useState<TrainingCourseResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [form, setForm] = useState<AssignmentRequest>({
    employee_id: '',
    course_id: '',
    due_date: '',
    priority: 'MEDIUM'
  })

  const loadData = async () => {
    if (!id) return
    try {
      setLoading(true)
      setError(null)
      const data = await get_assignment(id)
      setAssignment(data)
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
    loadData()
    loadEmployees()
    loadCourses()
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleEdit = () => {
    if (!assignment) return
    setForm({
      employee_id: assignment.employee_id,
      course_id: assignment.course_id,
      due_date: assignment.due_date,
      assigned_by: assignment.assigned_by,
      notes: assignment.notes,
      priority: assignment.priority
    })
    setShowEditModal(true)
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!assignment) return
    try {
      const updatedAssignment = await update_assignment(assignment.id, form)
      setAssignment(updatedAssignment)
      setShowEditModal(false)
      setToast('Assignment updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleBack = () => {
    navigate(-1)
  }

  const getEmployeeName = (employeeId: string) => {
    const employee = employees.find(e => e.id === employeeId)
    return employee ? `${employee.first_name} ${employee.last_name}` : employeeId
  }

  const getCourseName = (courseId: string) => {
    const course = courses.find(c => c.id === courseId)
    return course ? course.name : courseId
  }

  if (loading) return <div className="loading">Loading assignment...</div>
  if (error) return <div className="error">Error: {error}</div>
  if (!assignment) return <div className="empty-state">Assignment not found</div>

  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Assignment Details</h2>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-secondary" onClick={handleBack}>
              Back
            </button>
            <button className="btn btn-primary" onClick={handleEdit}>
              Edit
            </button>
          </div>
        </div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">ID</div>
              <div className="detail-value">{assignment.id}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Assignment Number</div>
              <div className="detail-value">{assignment.assignment_number}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Employee</div>
              <div className="detail-value">{getEmployeeName(assignment.employee_id)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Course</div>
              <div className="detail-value">{getCourseName(assignment.course_id)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Due Date</div>
              <div className="detail-value">
                {assignment.due_date}
                {assignment.is_overdue && <span className="overdue-icon">⚠</span>}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Assigned By</div>
              <div className="detail-value">{assignment.assigned_by || 'N/A'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Notes</div>
              <div className="detail-value">{assignment.notes || 'N/A'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Priority</div>
              <div className="detail-value">
                <span className={`pill pill-${assignment.priority.toLowerCase()}`}>
                  {assignment.priority}
                </span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">
                <span className={`pill pill-${assignment.status.toLowerCase().replace('_', '-')}`}>
                  {assignment.status}
                </span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Completed At</div>
              <div className="detail-value">
                {assignment.completed_at ? new Date(assignment.completed_at).toLocaleString() : 'N/A'}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Is Overdue</div>
              <div className="detail-value">{assignment.is_overdue ? 'Yes' : 'No'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{new Date(assignment.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated At</div>
              <div className="detail-value">{new Date(assignment.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Assignment</h3>
              <button className="close-btn" onClick={() => setShowEditModal(false)}>×</button>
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
    </div>
  )
}