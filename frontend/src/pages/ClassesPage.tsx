import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_classes, create_class, get_staff } from '../api-client'
import type { ClassResponse, ClassesListParams, ClassRequest, StaffResponse } from '../types'

export default function ClassesPage() {
  const [classes, setClasses] = useState<ClassResponse[]>([])
  const [staff, setStaff] = useState<StaffResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<ClassesListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState<ClassRequest>({
    name: '',
    grade: '',
    academic_year: '',
    teacher_id: '',
    capacity: 30,
    room_number: ''
  })
  const [toast, setToast] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    loadData()
  }, [filters])

  useEffect(() => {
    loadStaff()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadData = async () => {
    setLoading(true)
    try {
      const result = await get_classes(filters)
      setClasses(result.classes)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadStaff = async () => {
    try {
      const result = await get_staff({ role: 'teacher' })
      setStaff(result.staff)
    } catch (error) {
      console.error('Failed to load staff:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const created = await create_class(form)
      setClasses(prev => [created, ...prev])
      setToast('Class created successfully')
      setShowModal(false)
      resetForm()
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const resetForm = () => {
    setForm({
      name: '',
      grade: '',
      academic_year: '',
      teacher_id: '',
      capacity: 30,
      room_number: ''
    })
  }

  const handleFilterChange = (key: keyof ClassesListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined
    }))
  }

  const columns: Column<ClassResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'grade', header: 'Grade' },
    { key: 'academic_year', header: 'Academic Year' },
    { key: 'teacher_name', header: 'Teacher' },
    { 
      key: 'current_enrollment', 
      header: 'Enrollment',
      render: (value, row) => (
        <div>
          <span>{value}/{row.capacity}</span>
          <div style={{ 
            width: '60px', 
            height: '4px', 
            backgroundColor: 'var(--gray-200)', 
            borderRadius: '2px',
            marginTop: '2px',
            overflow: 'hidden'
          }}>
            <div
              style={{
                width: `${Math.min(100, (Number(value) / row.capacity) * 100)}%`,
                height: '100%',
                backgroundColor: Number(value) >= row.capacity ? 'var(--error-color)' : 'var(--success-color)',
                transition: 'width 0.3s ease'
              }}
            />
          </div>
        </div>
      )
    },
    { key: 'room_number', header: 'Room' }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Classes</h1>
        <button
          onClick={() => {
            resetForm()
            setShowModal(true)
          }}
          className="btn btn-primary"
        >
          + Add Class
        </button>
      </div>

      <div className="page-filters">
        <div className="filter-group">
          <label className="filter-label">Academic Year</label>
          <input
            type="text"
            className="input"
            placeholder="e.g., 2024-2025"
            value={filters.academic_year || ''}
            onChange={(e) => handleFilterChange('academic_year', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Grade</label>
          <input
            type="text"
            className="input"
            placeholder="e.g., 5th Grade"
            value={filters.grade || ''}
            onChange={(e) => handleFilterChange('grade', e.target.value)}
          />
        </div>
      </div>

      <div className="card">
        <DataTable
          data={classes}
          columns={columns}
          loading={loading}
        />
      </div>

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Add Class</h2>
              <button
                onClick={() => setShowModal(false)}
                className="modal-close"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">
                    Class Name <span className="form-required">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g., 5A, Grade 3 - Section B"
                    value={form.name}
                    onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Grade <span className="form-required">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g., 5th Grade, Kindergarten"
                    value={form.grade}
                    onChange={(e) => setForm(prev => ({ ...prev, grade: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Academic Year <span className="form-required">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g., 2024-2025"
                    value={form.academic_year}
                    onChange={(e) => setForm(prev => ({ ...prev, academic_year: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Teacher</label>
                  <select
                    className="form-select"
                    value={form.teacher_id}
                    onChange={(e) => setForm(prev => ({ ...prev, teacher_id: e.target.value }))}
                  >
                    <option value="">Select Teacher</option>
                    {staff.map((teacher) => (
                      <option key={teacher.id} value={teacher.id}>{teacher.full_name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Capacity</label>
                  <input
                    type="number"
                    className="form-input"
                    min="1"
                    max="50"
                    value={form.capacity}
                    onChange={(e) => setForm(prev => ({ ...prev, capacity: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Room Number</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g., A101, Room 25"
                    value={form.room_number}
                    onChange={(e) => setForm(prev => ({ ...prev, room_number: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn btn-primary"
                >
                  {submitting ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}