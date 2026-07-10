import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable from '../components/DataTable'
import { get_classes, create_class, update_class, get_current_user } from '../api-client'
import type { Class, ClassCreate, ClassUpdate, ClassListParams, User } from '../types'

export default function ClassesPage() {
  const navigate = useNavigate()
  const [classes, setClasses] = useState<Class[]>([])
  const [teachers, setTeachers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editClass, setEditClass] = useState<Class | null>(null)
  const [form, setForm] = useState<ClassCreate>({
    name: '',
    grade_level: '',
    academic_year: '',
    room_number: null,
    teacher_id: null
  })
  const [filters, setFilters] = useState<ClassListParams>({})
  const [toast, setToast] = useState<string | null>(null)
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)

  const loadData = async (params: ClassListParams = {}) => {
    try {
      setLoading(true)
      const classesData = await get_classes(params)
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

  const handleFilterChange = (key: keyof ClassListParams, value: string) => {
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
      if (editClass) {
        const updated = await update_class(editClass.id, form as ClassUpdate)
        setClasses(prev => prev.map(c => c.id === updated.id ? updated : c))
        setToast('Class updated successfully')
      } else {
        const created = await create_class(form)
        setClasses(prev => [created, ...prev])
        setToast('Class created successfully')
      }
      
      setShowModal(false)
      resetForm()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = (cls: Class) => {
    setEditClass(cls)
    setForm({
      name: cls.name,
      grade_level: cls.grade_level,
      academic_year: cls.academic_year,
      room_number: cls.room_number,
      teacher_id: cls.teacher_id
    })
    setShowModal(true)
  }

  const resetForm = () => {
    setEditClass(null)
    setForm({
      name: '',
      grade_level: '',
      academic_year: '',
      room_number: null,
      teacher_id: null
    })
  }

  const columns = [
    { key: 'name' as keyof Class, header: 'Class Name' },
    { key: 'grade_level' as keyof Class, header: 'Grade Level' },
    { key: 'teacher_name' as keyof Class, header: 'Teacher' },
    { key: 'student_count' as keyof Class, header: 'Students' },
    { key: 'room_number' as keyof Class, header: 'Room' },
    {
      key: 'id' as keyof Class,
      header: 'Actions',
      render: (_: any, cls: Class) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/classes/${cls.id}`)}>
            View Roster
          </button>
          <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(cls)}>
            Edit
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Classes</h1>
        <button className="btn btn-primary" onClick={() => { resetForm(); setShowModal(true); }}>
          + Add Class
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search classes..."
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
          <label className="form-label">Academic Year</label>
          <select
            className="form-select"
            onChange={(e) => setFilters(prev => ({ ...prev, academic_year: e.target.value || undefined }))}
          >
            <option value="">All Years</option>
            <option value="2023-24">2023-24</option>
            <option value="2024-25">2024-25</option>
            <option value="2025-26">2025-26</option>
          </select>
        </div>
      </div>

      <DataTable
        data={classes}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No classes found."
      />

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">{editClass ? 'Edit Class' : 'Add Class'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Class Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      required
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
                    <label className="form-label">Academic Year *</label>
                    <select
                      className="form-select"
                      value={form.academic_year}
                      onChange={(e) => setForm({ ...form, academic_year: e.target.value })}
                      required
                    >
                      <option value="">Select Year</option>
                      <option value="2023-24">2023-24</option>
                      <option value="2024-25">2024-25</option>
                      <option value="2025-26">2025-26</option>
                    </select>
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Room Number</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.room_number || ''}
                      onChange={(e) => setForm({ ...form, room_number: e.target.value || null })}
                    />
                  </div>
                </div>
              </div>
              
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editClass ? 'Update' : 'Create'} Class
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