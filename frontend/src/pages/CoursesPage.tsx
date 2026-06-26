import { useState, useEffect } from 'react'
import { get_courses, create_registration } from '../api-client'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
import type { CourseResponse, CourseListParams, RegistrationCreateRequest } from '../types'

export default function CoursesPage() {
  const [courses, setCourses] = useState<CourseResponse[]>([])
  const [filters, setFilters] = useState<CourseListParams>({ term: '2024-spring' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showRegisterModal, setShowRegisterModal] = useState(false)
  const [selectedCourse, setSelectedCourse] = useState<CourseResponse | null>(null)
  const [registerForm, setRegisterForm] = useState<RegistrationCreateRequest>({ student_id: '', course_id: '' })
  const [toast, setToast] = useState<string | null>(null)
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)

  const loadData = async (params: CourseListParams) => {
    try {
      setLoading(true)
      const data = await get_courses(params)
      setCourses(data.courses)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (filters.term) {
      loadData(filters)
    }
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce)
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined }))
    }, 300)
    setDebounce(timer)
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedCourse) return
    try {
      await create_registration({ student_id: registerForm.student_id, course_id: selectedCourse.id })
      setShowRegisterModal(false)
      setSelectedCourse(null)
      setRegisterForm({ student_id: '', course_id: '' })
      setToast('Registration successful')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openRegisterModal = (course: CourseResponse) => {
    setSelectedCourse(course)
    setRegisterForm({ student_id: '', course_id: course.id })
    setShowRegisterModal(true)
  }

  const columns: Column<CourseResponse>[] = [
    { key: 'code', header: 'Code' },
    { key: 'title', header: 'Title' },
    { key: 'instructor', header: 'Instructor' },
    {
      key: 'credits',
      header: 'Credits',
      render: (value) => value ? String(value) : '-'
    },
    { key: 'meeting_times', header: 'Meeting Times' },
    {
      key: 'enrolled',
      header: 'Enrollment',
      render: (_, row) => `${row.enrolled || 0}/${row.capacity || 0}`
    },
    {
      key: 'available',
      header: 'Availability',
      render: (value) => (
        <span className={`pill ${value ? 'pill-active' : 'pill-hold'}`}>
          {value ? 'Available' : 'Full'}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button
          className="btn btn-sm btn-primary"
          onClick={() => openRegisterModal(row)}
          disabled={!row.available}
        >
          Register
        </button>
      )
    }
  ]

  if (loading && courses.length === 0) return <div className="loading">Loading courses...</div>
  if (error) return <div className="error">Error: {error}</div>

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Courses</h1>
        <p className="page-description">Browse and register for courses</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Course Catalog</h2>
        </div>
        
        <div className="card-body">
          <div className="filters">
            <div className="input-group">
              <label>Term *</label>
              <select
                className="select"
                value={filters.term}
                onChange={(e) => setFilters(prev => ({ ...prev, term: e.target.value }))}
              >
                <option value="2024-spring">Spring 2024</option>
                <option value="2024-summer">Summer 2024</option>
                <option value="2024-fall">Fall 2024</option>
              </select>
            </div>
            
            <div className="input-group">
              <label>Search</label>
              <input
                type="text"
                className="input"
                placeholder="Course code or title..."
                onChange={(e) => handleSearchChange(e.target.value)}
              />
            </div>
            
            <div className="input-group">
              <label>Subject</label>
              <input
                type="text"
                className="input"
                placeholder="Subject..."
                onChange={(e) => setFilters(prev => ({ ...prev, subject: e.target.value || undefined }))}
              />
            </div>
            
            <div className="input-group">
              <label>Instructor</label>
              <input
                type="text"
                className="input"
                placeholder="Instructor name..."
                onChange={(e) => setFilters(prev => ({ ...prev, instructor: e.target.value || undefined }))}
              />
            </div>
            
            <div className="input-group">
              <label>
                <input
                  type="checkbox"
                  checked={filters.available_only || false}
                  onChange={(e) => setFilters(prev => ({ ...prev, available_only: e.target.checked || undefined }))}
                />
                {' '}Available Only
              </label>
            </div>
          </div>
          
          <DataTable data={courses} columns={columns} />
        </div>
      </div>

      {showRegisterModal && selectedCourse && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Register for Course</h3>
              <button className="modal-close" onClick={() => setShowRegisterModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div style={{ marginBottom: '1rem', padding: '1rem', background: 'var(--bg-secondary)', borderRadius: '6px' }}>
                <strong>{selectedCourse.code}: {selectedCourse.title}</strong>
                <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                  {selectedCourse.instructor} • {selectedCourse.credits} credits
                </div>
              </div>
              
              <form onSubmit={handleRegister}>
                <div className="form-group">
                  <label>Student ID *</label>
                  <input
                    type="text"
                    className="input"
                    required
                    placeholder="Enter student ID..."
                    value={registerForm.student_id}
                    onChange={(e) => setRegisterForm(prev => ({ ...prev, student_id: e.target.value }))}
                  />
                </div>
                
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowRegisterModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">Register</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  )
}