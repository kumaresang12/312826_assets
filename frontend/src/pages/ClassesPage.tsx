import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_classes, create_class, update_class, delete_class, get_instructors } from '../api-client'
import type { ClassResponse, ClassRequest, ClassListParams, InstructorResponse } from '../types'
import { CLASS_STATUS_OPTIONS, DAY_OF_WEEK_OPTIONS } from '../types'

export default function ClassesPage() {
  const [classes, setClasses] = useState<ClassResponse[]>([])
  const [instructors, setInstructors] = useState<InstructorResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState<ClassListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingClass, setEditingClass] = useState<ClassResponse | null>(null)
  const [formData, setFormData] = useState<ClassRequest>({
    class_code: '',
    class_name: '',
    instructor_id: '',
    department: '',
    start_time: '',
    end_time: '',
    room: '',
    days_of_week: [],
    capacity: 30,
    status: 'active'
  })
  const [toast, setToast] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)

  const loadClasses = async (params: ClassListParams = {}) => {
    setLoading(true)
    try {
      const response = await get_classes(params)
      setClasses(response.items)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadInstructors = async () => {
    try {
      const response = await get_instructors({ status: 'active' })
      setInstructors(response.items)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  useEffect(() => {
    loadClasses(filters)
  }, [filters])

  useEffect(() => {
    loadInstructors()
  }, [])

  const handleFilterChange = (key: keyof ClassListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }))
  }

  const handleCreate = async () => {
    setSaving(true)
    try {
      const created = await create_class(formData)
      setClasses(prev => [created, ...prev])
      setShowCreateModal(false)
      setFormData({
        class_code: '',
        class_name: '',
        instructor_id: '',
        department: '',
        start_time: '',
        end_time: '',
        room: '',
        days_of_week: [],
        capacity: 30,
        status: 'active'
      })
      setToast('Class created successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = async () => {
    if (!editingClass) return
    setSaving(true)
    try {
      const updated = await update_class(editingClass.id, formData)
      setClasses(prev => prev.map(c => c.id === updated.id ? updated : c))
      setShowEditModal(false)
      setEditingClass(null)
      setToast('Class updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this class?')) return
    setDeleting(id)
    try {
      await delete_class(id)
      setClasses(prev => prev.filter(c => c.id !== id))
      setToast('Class deleted successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setDeleting(null)
    }
  }

  const openEditModal = (classItem: ClassResponse) => {
    setEditingClass(classItem)
    setFormData({
      class_code: classItem.class_code,
      class_name: classItem.class_name,
      instructor_id: classItem.instructor_id,
      department: classItem.department,
      start_time: classItem.start_time,
      end_time: classItem.end_time,
      room: classItem.room,
      days_of_week: classItem.days_of_week || [],
      capacity: classItem.capacity || 30,
      status: classItem.status
    })
    setShowEditModal(true)
  }

  const handleDayToggle = (day: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      days_of_week: checked
        ? [...(prev.days_of_week || []), day as any]
        : (prev.days_of_week || []).filter(d => d !== day)
    }))
  }

  const columns: Column<ClassResponse>[] = [
    { key: 'class_code', header: 'Code' },
    { key: 'class_name', header: 'Class Name' },
    { key: 'instructor_name', header: 'Instructor' },
    { key: 'department', header: 'Department' },
    { key: 'start_time', header: 'Start Time' },
    { key: 'end_time', header: 'End Time' },
    { key: 'room', header: 'Room' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
          <button
            className="btn btn-sm btn-secondary"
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
        <h1 className="page-title">Classes</h1>
        <p className="page-subtitle">Manage class schedules and instructors</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">All Classes</h2>
          <button
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + Add Class
          </button>
        </div>
        <div className="card-body">
          <div className="filters">
            <div className="form-group">
              <label className="form-label">Search</label>
              <input
                type="text"
                className="form-input"
                placeholder="Search by name or code..."
                value={filters.search || ''}
                onChange={(e) => handleFilterChange('search', e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Instructor</label>
              <select
                className="form-select"
                value={filters.instructor_id || ''}
                onChange={(e) => handleFilterChange('instructor_id', e.target.value)}
              >
                <option value="">All</option>
                {instructors.map(instructor => (
                  <option key={instructor.id} value={instructor.id}>
                    {instructor.first_name} {instructor.last_name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Department</label>
              <input
                type="text"
                className="form-input"
                placeholder="Department"
                value={filters.department || ''}
                onChange={(e) => handleFilterChange('department', e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="form-select"
                value={filters.status || ''}
                onChange={(e) => handleFilterChange('status', e.target.value)}
              >
                <option value="">All</option>
                {CLASS_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
          </div>

          <DataTable
            data={classes}
            columns={columns}
            loading={loading}
            emptyMessage="No classes found"
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add New Class</h3>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Class Code *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.class_code}
                    onChange={(e) => setFormData(prev => ({ ...prev, class_code: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={formData.status}
                    onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    {CLASS_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group form-grid-full">
                  <label className="form-label">Class Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.class_name}
                    onChange={(e) => setFormData(prev => ({ ...prev, class_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Instructor *</label>
                  <select
                    className="form-select"
                    value={formData.instructor_id}
                    onChange={(e) => setFormData(prev => ({ ...prev, instructor_id: e.target.value }))}
                  >
                    <option value="">Select Instructor</option>
                    {instructors.map(instructor => (
                      <option key={instructor.id} value={instructor.id}>
                        {instructor.first_name} {instructor.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Department *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.department}
                    onChange={(e) => setFormData(prev => ({ ...prev, department: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Start Time *</label>
                  <input
                    type="time"
                    className="form-input"
                    value={formData.start_time}
                    onChange={(e) => setFormData(prev => ({ ...prev, start_time: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Time *</label>
                  <input
                    type="time"
                    className="form-input"
                    value={formData.end_time}
                    onChange={(e) => setFormData(prev => ({ ...prev, end_time: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Room *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.room}
                    onChange={(e) => setFormData(prev => ({ ...prev, room: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Capacity</label>
                  <input
                    type="number"
                    className="form-input"
                    value={formData.capacity}
                    onChange={(e) => setFormData(prev => ({ ...prev, capacity: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group form-grid-full">
                  <label className="form-label">Days of Week</label>
                  <div className="checkbox-group">
                    {DAY_OF_WEEK_OPTIONS.map(day => (
                      <div key={day} className="checkbox-item">
                        <input
                          type="checkbox"
                          id={day}
                          checked={(formData.days_of_week || []).includes(day)}
                          onChange={(e) => handleDayToggle(day, e.target.checked)}
                        />
                        <label htmlFor={day}>{day}</label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setShowCreateModal(false)}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleCreate}
                disabled={saving}
              >
                {saving ? 'Creating...' : 'Create Class'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Class</h3>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Class Code *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.class_code}
                    onChange={(e) => setFormData(prev => ({ ...prev, class_code: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={formData.status}
                    onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    {CLASS_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group form-grid-full">
                  <label className="form-label">Class Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.class_name}
                    onChange={(e) => setFormData(prev => ({ ...prev, class_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Instructor *</label>
                  <select
                    className="form-select"
                    value={formData.instructor_id}
                    onChange={(e) => setFormData(prev => ({ ...prev, instructor_id: e.target.value }))}
                  >
                    <option value="">Select Instructor</option>
                    {instructors.map(instructor => (
                      <option key={instructor.id} value={instructor.id}>
                        {instructor.first_name} {instructor.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Department *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.department}
                    onChange={(e) => setFormData(prev => ({ ...prev, department: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Start Time *</label>
                  <input
                    type="time"
                    className="form-input"
                    value={formData.start_time}
                    onChange={(e) => setFormData(prev => ({ ...prev, start_time: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Time *</label>
                  <input
                    type="time"
                    className="form-input"
                    value={formData.end_time}
                    onChange={(e) => setFormData(prev => ({ ...prev, end_time: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Room *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.room}
                    onChange={(e) => setFormData(prev => ({ ...prev, room: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Capacity</label>
                  <input
                    type="number"
                    className="form-input"
                    value={formData.capacity}
                    onChange={(e) => setFormData(prev => ({ ...prev, capacity: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group form-grid-full">
                  <label className="form-label">Days of Week</label>
                  <div className="checkbox-group">
                    {DAY_OF_WEEK_OPTIONS.map(day => (
                      <div key={day} className="checkbox-item">
                        <input
                          type="checkbox"
                          id={day}
                          checked={(formData.days_of_week || []).includes(day)}
                          onChange={(e) => handleDayToggle(day, e.target.checked)}
                        />
                        <label htmlFor={day}>{day}</label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setShowEditModal(false)}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleEdit}
                disabled={saving}
              >
                {saving ? 'Updating...' : 'Update Class'}
              </button>
            </div>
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