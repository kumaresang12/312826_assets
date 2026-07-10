import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_student, get_student_report, update_student } from '../api-client'
import { STUDENT_STATUS_OPTIONS } from '../types'
import type { Student, StudentUpdate, StudentReport } from '../types'

export default function StudentPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [student, setStudent] = useState<Student | null>(null)
  const [report, setReport] = useState<StudentReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState<StudentUpdate>({})
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    
    const loadData = async () => {
      try {
        setLoading(true)
        const [studentData, reportData] = await Promise.all([
          get_student(id),
          get_student_report(id)
        ])
        setStudent(studentData)
        setReport(reportData)
        setError('')
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }
    
    loadData()
  }, [id])

  const handleEdit = () => {
    if (!student) return
    
    setForm({
      first_name: student.first_name,
      last_name: student.last_name,
      date_of_birth: student.date_of_birth,
      grade_level: student.grade_level,
      parent_name: student.parent_name,
      parent_phone: student.parent_phone,
      parent_email: student.parent_email,
      emergency_contact: student.emergency_contact,
      photo_url: student.photo_url,
      status: student.status
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return
    
    try {
      const updated = await update_student(id, form)
      setStudent(updated)
      setToast('Student updated successfully')
      setShowModal(false)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  if (loading) {
    return <div className="loading">Loading student details...</div>
  }

  if (error) {
    return <div className="error">{error}</div>
  }

  if (!student || !report) {
    return <div className="error">Student not found</div>
  }

  const getStatusBadge = (status: string) => {
    const badges = {
      'PRESENT': 'badge-success',
      'ABSENT': 'badge-error',
      'LATE': 'badge-warning',
      'EXCUSED': 'badge-info',
      'SICK': 'badge-warning'
    }
    return badges[status as keyof typeof badges] || 'badge-gray'
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Student Details</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-primary" onClick={handleEdit}>
            Edit Student
          </button>
          <button className="btn btn-secondary" onClick={() => navigate('/students')}>
            Back to Students
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }}>
        <div className="card">
          <div className="card-header">Student Information</div>
          <div className="card-body">
            <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
              {student.photo_url ? (
                <img 
                  src={student.photo_url} 
                  alt={`${student.first_name} ${student.last_name}`}
                  style={{ width: '100px', height: '100px', borderRadius: '50%', objectFit: 'cover' }}
                />
              ) : (
                <div style={{ 
                  width: '100px', 
                  height: '100px', 
                  borderRadius: '50%', 
                  backgroundColor: 'var(--primary)', 
                  color: 'var(--white)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '2rem',
                  fontWeight: '600',
                  margin: '0 auto'
                }}>
                  {student.first_name.charAt(0)}{student.last_name.charAt(0)}
                </div>
              )}
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="form-label">Full Name</label>
                <div className="form-input" style={{ backgroundColor: 'var(--gray-50)' }}>
                  {student.first_name} {student.last_name}
                </div>
              </div>
              
              <div>
                <label className="form-label">Enrollment Number</label>
                <div className="form-input" style={{ backgroundColor: 'var(--gray-50)' }}>
                  {student.enrollment_number}
                </div>
              </div>
              
              <div>
                <label className="form-label">Grade Level</label>
                <div className="form-input" style={{ backgroundColor: 'var(--gray-50)' }}>
                  {student.grade_level}
                </div>
              </div>
              
              <div>
                <label className="form-label">Status</label>
                <div className="form-input" style={{ backgroundColor: 'var(--gray-50)' }}>
                  <span className={`badge ${student.status === 'ACTIVE' ? 'badge-success' : 'badge-gray'}`}>
                    {student.status}
                  </span>
                </div>
              </div>
              
              <div>
                <label className="form-label">Date of Birth</label>
                <div className="form-input" style={{ backgroundColor: 'var(--gray-50)' }}>
                  {student.date_of_birth || 'Not provided'}
                </div>
              </div>
              
              <div>
                <label className="form-label">Parent Contact</label>
                <div className="form-input" style={{ backgroundColor: 'var(--gray-50)' }}>
                  {student.parent_name || 'Not provided'}
                  {student.parent_phone && <div>{student.parent_phone}</div>}
                  {student.parent_email && <div>{student.parent_email}</div>}
                </div>
              </div>
              
              <div>
                <label className="form-label">Emergency Contact</label>
                <div className="form-input" style={{ backgroundColor: 'var(--gray-50)' }}>
                  {student.emergency_contact || 'Not provided'}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div>
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <div className="card-header">Attendance Summary</div>
            <div className="card-body">
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-number">{report.total_days}</div>
                  <div className="stat-label">Total Days</div>
                </div>
                <div className="stat-card">
                  <div className="stat-number">{report.present}</div>
                  <div className="stat-label">Present</div>
                </div>
                <div className="stat-card">
                  <div className="stat-number">{report.absent}</div>
                  <div className="stat-label">Absent</div>
                </div>
                <div className="stat-card">
                  <div className="stat-number">{report.attendance_rate.toFixed(1)}%</div>
                  <div className="stat-label">Attendance Rate</div>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">Recent Attendance Records</div>
            <div className="card-body">
              {report.recent_records.length === 0 ? (
                <div className="empty-state">No attendance records found</div>
              ) : (
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Class</th>
                        <th>Status</th>
                        <th>Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.recent_records.map(record => (
                        <tr key={record.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/attendance?student_id=${student.id}`)}>
                          <td>{record.date}</td>
                          <td>{record.class_name}</td>
                          <td>
                            <span className={`badge ${getStatusBadge(record.status)}`}>
                              {record.status}
                            </span>
                          </td>
                          <td>{record.notes || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.first_name || ''}
                      onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                    />
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.last_name || ''}
                      onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                    />
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Grade Level</label>
                    <select
                      className="form-select"
                      value={form.grade_level || ''}
                      onChange={(e) => setForm({ ...form, grade_level: e.target.value })}
                    >
                      <option value="">Select Grade</option>
                      {['K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map(grade => (
                        <option key={grade} value={grade}>{grade}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={form.status || ''}
                      onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                    >
                      {STUDENT_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Date of Birth</label>
                    <input
                      type="date"
                      className="form-input"
                      value={form.date_of_birth || ''}
                      onChange={(e) => setForm({ ...form, date_of_birth: e.target.value || null })}
                    />
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Parent Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.parent_name || ''}
                      onChange={(e) => setForm({ ...form, parent_name: e.target.value || null })}
                    />
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Parent Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={form.parent_phone || ''}
                      onChange={(e) => setForm({ ...form, parent_phone: e.target.value || null })}
                    />
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Parent Email</label>
                    <input
                      type="email"
                      className="form-input"
                      value={form.parent_email || ''}
                      onChange={(e) => setForm({ ...form, parent_email: e.target.value || null })}
                    />
                  </div>
                  
                  <div className="form-group full-width">
                    <label className="form-label">Emergency Contact</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.emergency_contact || ''}
                      onChange={(e) => setForm({ ...form, emergency_contact: e.target.value || null })}
                    />
                  </div>
                  
                  <div className="form-group full-width">
                    <label className="form-label">Photo URL</label>
                    <input
                      type="url"
                      className="form-input"
                      value={form.photo_url || ''}
                      onChange={(e) => setForm({ ...form, photo_url: e.target.value || null })}
                    />
                  </div>
                </div>
              </div>
              
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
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

      {toast && (
        <div className="toast">
          {toast}
          <button className="modal-close" onClick={() => setToast(null)}>&times;</button>
        </div>
      )}
    </div>
  )
}