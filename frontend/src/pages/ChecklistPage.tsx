import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_student, get_student_checklist, update_checklist_item, update_student } from '../api-client'
import type { StudentResponse, ChecklistItemResponse, ChecklistCategory, ChecklistStatus, StudentRequest } from '../types'
import { CHECKLIST_STATUS_OPTIONS } from '../types'

export default function ChecklistPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [student, setStudent] = useState<StudentResponse | null>(null)
  const [checklist, setChecklist] = useState<ChecklistItemResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [editingStudent, setEditingStudent] = useState(false)
  const [updatingItem, setUpdatingItem] = useState<string | null>(null)
  
  const [editForm, setEditForm] = useState<StudentRequest>({
    email: '',
    first_name: '',
    last_name: '',
    phone: '',
    enrollment_term: '',
    program: '',
    student_id_number: ''
  })

  const loadData = async () => {
    if (!id) return
    try {
      setLoading(true)
      const [studentData, checklistData] = await Promise.all([
        get_student(id),
        get_student_checklist(id)
      ])
      setStudent(studentData)
      setChecklist(checklistData)
      setEditForm({
        email: studentData.email,
        first_name: studentData.first_name,
        last_name: studentData.last_name,
        phone: studentData.phone || '',
        enrollment_term: studentData.enrollment_term,
        program: studentData.program || '',
        student_id_number: studentData.student_id_number || ''
      })
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!student) return
    try {
      const updatedStudent = await update_student(student.id, editForm)
      setStudent(updatedStudent)
      setEditingStudent(false)
      setToast('Student updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleStatusChange = async (itemId: string, newStatus: ChecklistStatus) => {
    if (!student) return
    try {
      setUpdatingItem(itemId)
      const updatedItem = await update_checklist_item(student.id, itemId, { status: newStatus })
      setChecklist(checklist.map(item => item.id === itemId ? updatedItem : item))
      await loadData()
      setToast('Checklist item updated')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setUpdatingItem(null)
    }
  }

  const groupedChecklist = checklist.reduce((groups, item) => {
    const category = item.category
    if (!groups[category]) {
      groups[category] = []
    }
    groups[category].push(item)
    return groups
  }, {} as Record<ChecklistCategory, ChecklistItemResponse[]>)

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'Not set'
    return new Date(dateStr).toLocaleDateString()
  }

  if (loading) {
    return <div className="loading">Loading student details...</div>
  }

  if (error) {
    return (
      <div className="card">
        <div className="card-body">
          <p>Error: {error}</p>
          <button className="btn btn-primary" onClick={() => navigate('/students')}>
            Back to Students
          </button>
        </div>
      </div>
    )
  }

  if (!student) return null

  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      
      <div className="page-header">
        <h1 className="page-title">Student Details</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
          <button className="btn btn-primary" onClick={() => setEditingStudent(true)}>
            Edit
          </button>
        </div>
      </div>

      <div className="student-header">
        <div className="student-info">
          <div className="student-field">
            <div className="student-field-label">Student ID</div>
            <div className="student-field-value">{student.student_id_number || 'Not set'}</div>
          </div>
          <div className="student-field">
            <div className="student-field-label">Name</div>
            <div className="student-field-value">{student.first_name} {student.last_name}</div>
          </div>
          <div className="student-field">
            <div className="student-field-label">Email</div>
            <div className="student-field-value">{student.email}</div>
          </div>
          <div className="student-field">
            <div className="student-field-label">Phone</div>
            <div className="student-field-value">{student.phone || 'Not provided'}</div>
          </div>
          <div className="student-field">
            <div className="student-field-label">Enrollment Term</div>
            <div className="student-field-value">{student.enrollment_term}</div>
          </div>
          <div className="student-field">
            <div className="student-field-label">Program</div>
            <div className="student-field-value">{student.program || 'Not specified'}</div>
          </div>
          <div className="student-field">
            <div className="student-field-label">Status</div>
            <div className="student-field-value">
              <span className={`status-pill status-${student.status}`}>
                {student.status}
              </span>
            </div>
          </div>
          <div className="student-field">
            <div className="student-field-label">Created</div>
            <div className="student-field-value">{formatDate(student.created_at)}</div>
          </div>
        </div>
        
        <div className="progress-section">
          <span className="progress-label">Progress: {student.progress_percentage}%</span>
          <div className="progress-bar" style={{ flex: 1 }}>
            <div className="progress-fill" style={{ width: `${student.progress_percentage}%` }} />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <h2 style={{ marginBottom: '1.5rem' }}>Onboarding Checklist</h2>
          
          {Object.entries(groupedChecklist).map(([category, items]) => (
            <div key={category} className="checklist-section">
              <h3>{category.charAt(0).toUpperCase() + category.slice(1)}</h3>
              {items.sort((a, b) => a.order_index - b.order_index).map((item) => (
                <div key={item.id} className="checklist-item">
                  <div className="checklist-item-content">
                    <div className="checklist-item-title">
                      {item.title}
                      {item.required && <span style={{ color: 'var(--red-500)', marginLeft: '4px' }}>*</span>}
                    </div>
                    <div className="checklist-item-description">{item.description}</div>
                    <div className="checklist-item-meta">
                      <span>Due: {formatDate(item.due_date)}</span>
                      {item.completed_at && <span>Completed: {formatDate(item.completed_at)}</span>}
                    </div>
                    {item.notes && (
                      <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--gray-600)' }}>
                        Notes: {item.notes}
                      </div>
                    )}
                  </div>
                  <div>
                    <select
                      className="form-select"
                      value={item.status}
                      onChange={(e) => handleStatusChange(item.id, e.target.value as ChecklistStatus)}
                      disabled={updatingItem === item.id}
                      style={{ minWidth: '120px' }}
                    >
                      {CHECKLIST_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          ))}

          {checklist.length === 0 && (
            <div className="empty-state">No checklist items found for this student.</div>
          )}
        </div>
      </div>

      {editingStudent && (
        <div className="modal-overlay" onClick={() => setEditingStudent(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Email *</label>
                    <input
                      type="email"
                      className="form-input"
                      required
                      value={editForm.email}
                      onChange={(e) => setEditForm({...editForm, email: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={editForm.first_name}
                      onChange={(e) => setEditForm({...editForm, first_name: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={editForm.last_name}
                      onChange={(e) => setEditForm({...editForm, last_name: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.phone}
                      onChange={(e) => setEditForm({...editForm, phone: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Enrollment Term *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={editForm.enrollment_term}
                      onChange={(e) => setEditForm({...editForm, enrollment_term: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Program</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.program}
                      onChange={(e) => setEditForm({...editForm, program: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Student ID Number</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.student_id_number}
                      onChange={(e) => setEditForm({...editForm, student_id_number: e.target.value})}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingStudent(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}