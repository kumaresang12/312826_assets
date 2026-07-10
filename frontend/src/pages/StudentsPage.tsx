import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable from '../components/DataTable'
import { get_students, create_student, update_student, delete_student, get_classes } from '../api-client'
import { STUDENT_STATUS_OPTIONS } from '../types'
import type { Student, StudentCreate, StudentUpdate, StudentListParams, Class } from '../types'

export default function StudentsPage() {
  const navigate = useNavigate()
  const [students, setStudents] = useState<Student[]>([])
  const [classes, setClasses] = useState<Class[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editStudent, setEditStudent] = useState<Student | null>(null)
  const [form, setForm] = useState<StudentCreate>({
    enrollment_number: '',
    first_name: '',
    last_name: '',
    date_of_birth: null,
    grade_level: '',
    parent_name: null,
    parent_phone: null,
    parent_email: null,
    emergency_contact: null,
    photo_url: null
  })
  const [filters, setFilters] = useState<StudentListParams>({})
  const [toast, setToast] = useState<string | null>(null)
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)

  const loadData = async (params: StudentListParams = {}) => {
    try {
      setLoading(true)
      const [studentsData, classesData] = await Promise.all([
        get_students(params),
        get_classes()
      ])
      setStudents(studentsData.items)
      setClasses(classesData.items)
      setError('')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  const handleFilterChange = (key: keyof StudentListParams, value: string) => {
    if (debounce) clearTimeout(debounce)
    
    const newDebounce = setTimeout(() => {
      setFilters(prev => ({
        ...prev,
        [key]: value || undefined
      }))
    }, 300)
    
    setDebounce(newDebounce)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      if (editStudent) {
        const updated = await update_student(editStudent.id, form as StudentUpdate)
        setStudents(prev => prev.map(s => s.id === updated.id ? updated : s))
        setToast('Student updated successfully')
      } else {
        const created = await create_student(form)
        setStudents(prev => [created, ...prev])
        setToast('Student created successfully')
      }
      
      setShowModal(false)
      resetForm()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = (student: Student) => {
    setEditStudent(student)
    setForm({
      enrollment_number: student.enrollment_number,
      first_name: student.first_name,
      last_name: student.last_name,
      date_of_birth: student.date_of_birth,
      grade_level: student.grade_level,
      parent_name: student.parent_name,
      parent_phone: student.parent_phone,
      parent_email: student.parent_email,
      emergency_contact: student.emergency_contact,
      photo_url: student.photo_url
    })
    setShowModal(true)
  }

  const handleDelete = async (student: Student) => {
    if (!window.confirm(`Delete student ${student.first_name} ${student.last_name}?`)) return
    
    try {
      await delete_student(student.id)
      setStudents(prev => prev.filter(s => s.id !== student.id))
      setToast('Student deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const resetForm = () => {
    setEditStudent(null)
    setForm({
      enrollment_number: '',
      first_name: '',
      last_name: '',
      date_of_birth: null,
      grade_level: '',
      parent_name: null,
      parent_phone: null,
      parent_email: null,
      emergency_contact: null,
      photo_url: null
    })
  }

  const columns = [
    {
      key: 'photo_url' as keyof Student,
      header: 'Photo',
      render: (_: any, student: Student) => (
        student.photo_url ? (
          <img src={student.photo_url} alt={`${student.first_name} ${student.last_name}`} className="avatar" />
        ) : (
          <div className="avatar">
            {student.first_name.charAt(0)}{student.last_name.charAt(0)}
          </div>
        )
      )
    },
    { key: 'enrollment_number' as keyof Student, header: 'Enrollment #' },
    {
      key: 'first_name' as keyof Student,
      header: 'Full Name',
      render: (_: any, student: Student) => `${student.first_name} ${student.last_name}`
    },
    { key: 'grade_level' as keyof Student, header: 'Grade' },
    { key: 'parent_phone' as keyof Student, header: 'Parent Phone' },
    {
      key: 'status' as keyof Student,
      header: 'Status',
      render: (status: any) => (
        <span className={`badge ${status === 'ACTIVE' ? 'badge-success' : 'badge-gray'}`}>
          {status}
        </span>
      )
    },
    {
      key: 'id' as keyof Student,
      header: 'Actions',
      render: (_: any, student: Student) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/students/${student.id}`)}>
            View Details
          </button>
          <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(student)}>
            Edit
          </button>
          <button className="btn btn-sm btn-secondary" onClick={() => handleDelete(student)}>
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <button className="btn btn-primary" onClick={() => { resetForm(); setShowModal(true); }}>
          + Add Student
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search students..."
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        
        <div className="form-group">
          <label className="form-label">Grade Level</label>
          <select
            className="form-select"
            onChange={(e) => setFilters(prev => ({ ...prev, grade_level: e.target.value || undefined }))}
          >
            <option value="">All Grades</option>
            {['K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map(grade => (
              <option key={grade} value={grade}>{grade}</option>
            ))}
          </select>
        </div>
        
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any || undefined }))}
          >
            <option value="">All Status</option>
            {STUDENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        
        <div className="form-group">
          <label className="form-label">Class</label>
          <select
            className="form-select"
            onChange={(e) => setFilters(prev => ({ ...prev, class_id: e.target.value || undefined }))}
          >
            <option value="">All Classes</option>
            {classes.map(cls => (
              <option key={cls.id} value={cls.id}>{cls.name}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        data={students}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No students found."
      />

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">{editStudent ? 'Edit Student' : 'Add Student'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Enrollment Number *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.enrollment_number}
                      onChange={(e) => setForm({ ...form, enrollment_number: e.target.value })}
                      required
                      disabled={!!editStudent}
                    />
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Grade Level *</label>
                    <select
                      className="form-select"
                      value={form.grade_level}
                      onChange={(e) => setForm({ ...form, grade_level: e.target.value })}
                      required
                    >
                      <option value="">Select Grade</option>
                      {['K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map(grade => (
                        <option key={grade} value={grade}>{grade}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.first_name}
                      onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                      required
                    />
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.last_name}
                      onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                      required
                    />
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
                  {editStudent ? 'Update' : 'Create'} Student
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