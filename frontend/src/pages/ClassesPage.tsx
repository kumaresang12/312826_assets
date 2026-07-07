import { useState, useEffect } from 'react'
import { get_classes, create_class, update_class, delete_class, generate_class_qr_code } from '../api-client'
import DataTable, { Column } from '../components/DataTable'
import type { ClassResponse, ClassListParams, ClassRequest, QRCodeResponse } from '../types'
import { CLASS_STATUS_OPTIONS } from '../types'

export default function ClassesPage() {
  const [classes, setClasses] = useState<ClassResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<ClassListParams>({})
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([])
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editClass, setEditClass] = useState<ClassResponse | null>(null)
  const [qrCode, setQrCode] = useState<QRCodeResponse | null>(null)
  const [createForm, setCreateForm] = useState<ClassRequest>({
    name: '',
    course_code: '',
    instructor_id: '',
    start_time: '',
    end_time: '',
    location: '',
    max_capacity: undefined,
    status: 'active'
  })
  const [editForm, setEditForm] = useState<ClassRequest>({
    name: '',
    course_code: '',
    instructor_id: '',
    start_time: '',
    end_time: '',
    location: '',
    max_capacity: undefined,
    status: 'active'
  })
  const [toast, setToast] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    loadData()
  }, [filters])

  useEffect(() => {
    setFilters({ ...filters, status: selectedStatuses.length > 0 ? selectedStatuses[0] : undefined })
  }, [selectedStatuses])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadData = async () => {
    setLoading(true)
    try {
      const response = await get_classes(filters)
      setClasses(response.classes)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (value: string) => {
    if (searchDebounce) {
      clearTimeout(searchDebounce)
    }
    
    const timer = setTimeout(() => {
      setFilters({ ...filters, search: value || undefined })
    }, 300)
    
    setSearchDebounce(timer)
  }

  const handleStatusFilter = (status: string, checked: boolean) => {
    if (checked) {
      setSelectedStatuses([...selectedStatuses, status])
    } else {
      setSelectedStatuses(selectedStatuses.filter(s => s !== status))
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const created = await create_class(createForm)
      setClasses([created, ...classes])
      setShowCreateModal(false)
      setCreateForm({
        name: '',
        course_code: '',
        instructor_id: '',
        start_time: '',
        end_time: '',
        location: '',
        max_capacity: undefined,
        status: 'active'
      })
      setToast('Class created successfully!')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (cls: ClassResponse) => {
    setEditClass(cls)
    setEditForm({
      name: cls.name,
      course_code: cls.course_code,
      instructor_id: cls.instructor_id,
      start_time: cls.start_time,
      end_time: cls.end_time,
      location: cls.location,
      max_capacity: cls.max_capacity,
      status: cls.status
    })
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editClass) return

    setSubmitting(true)
    try {
      const updated = await update_class(editClass.id, editForm)
      setClasses(classes.map(c => c.id === updated.id ? updated : c))
      setEditClass(null)
      setToast('Class updated successfully!')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (cls: ClassResponse) => {
    if (!window.confirm(`Are you sure you want to delete ${cls.name}?`)) {
      return
    }

    try {
      await delete_class(cls.id)
      setClasses(classes.filter(c => c.id !== cls.id))
      setToast('Class deleted successfully!')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleGenerateQR = async (cls: ClassResponse) => {
    try {
      const qr = await generate_class_qr_code(cls.id)
      setQrCode(qr)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const columns: Column<ClassResponse>[] = [
    {
      key: 'course_code',
      header: 'Course Code'
    },
    {
      key: 'name',
      header: 'Name'
    },
    {
      key: 'instructor_id',
      header: 'Instructor',
      render: (value) => String(value).substring(0, 8) + '...'
    },
    {
      key: 'start_time',
      header: 'Start Time',
      render: (value) => new Date(String(value)).toLocaleString()
    },
    {
      key: 'location',
      header: 'Location'
    },
    {
      key: 'enrolled_count',
      header: 'Enrolled',
      render: (value, row) => `${value}${row.max_capacity ? `/${row.max_capacity}` : ''}`
    },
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
        <div className="actions-cell">
          <button
            className="icon-btn"
            onClick={() => handleEdit(row)}
            title="Edit"
          >
            ✏️
          </button>
          <button
            className="icon-btn"
            onClick={() => handleGenerateQR(row)}
            title="Generate QR"
          >
            📱
          </button>
          <button
            className="icon-btn delete"
            onClick={() => handleDelete(row)}
            title="Delete"
          >
            🗑️
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1>Classes</h1>
        <div className="page-actions">
          <button className="btn" onClick={() => loadData()}>
            Refresh
          </button>
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + Add Class
          </button>
        </div>
      </div>

      <div className="filters-section">
        <div className="filters-row">
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input
              type="text"
              className="input"
              placeholder="Search by name or course code..."
              onChange={(e) => handleSearch(e.target.value)}
            />
          </div>

          <div className="filter-group">
            <label className="filter-label">Status</label>
            <div className="checkbox-group">
              {CLASS_STATUS_OPTIONS.map((status) => (
                <div key={status} className="checkbox-item">
                  <input
                    type="checkbox"
                    id={`status-${status}`}
                    checked={selectedStatuses.includes(status)}
                    onChange={(e) => handleStatusFilter(status, e.target.checked)}
                  />
                  <label htmlFor={`status-${status}`}>{status}</label>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <DataTable
        data={classes}
        columns={columns}
        loading={loading}
        emptyMessage="No classes found"
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Create Class</h3>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.name}
                    onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Course Code *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.course_code}
                    onChange={(e) => setCreateForm({ ...createForm, course_code: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Instructor ID *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.instructor_id}
                    onChange={(e) => setCreateForm({ ...createForm, instructor_id: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Start Time *</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={createForm.start_time}
                    onChange={(e) => setCreateForm({ ...createForm, start_time: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Time *</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={createForm.end_time}
                    onChange={(e) => setCreateForm({ ...createForm, end_time: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Location *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.location}
                    onChange={(e) => setCreateForm({ ...createForm, location: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Max Capacity</label>
                  <input
                    type="number"
                    className="form-input"
                    value={createForm.max_capacity || ''}
                    onChange={(e) => setCreateForm({ ...createForm, max_capacity: e.target.value ? Number(e.target.value) : undefined })}
                    min="1"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={createForm.status}
                    onChange={(e) => setCreateForm({ ...createForm, status: e.target.value as any })}
                  >
                    {CLASS_STATUS_OPTIONS.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editClass && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Class</h3>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Course Code *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.course_code}
                    onChange={(e) => setEditForm({ ...editForm, course_code: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Instructor ID *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.instructor_id}
                    onChange={(e) => setEditForm({ ...editForm, instructor_id: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Start Time *</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={editForm.start_time}
                    onChange={(e) => setEditForm({ ...editForm, start_time: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Time *</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={editForm.end_time}
                    onChange={(e) => setEditForm({ ...editForm, end_time: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Location *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.location}
                    onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Max Capacity</label>
                  <input
                    type="number"
                    className="form-input"
                    value={editForm.max_capacity || ''}
                    onChange={(e) => setEditForm({ ...editForm, max_capacity: e.target.value ? Number(e.target.value) : undefined })}
                    min="1"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                  >
                    {CLASS_STATUS_OPTIONS.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn"
                  onClick={() => setEditClass(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {qrCode && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">QR Code Generated</h3>
            </div>
            <div className="modal-body" style={{ textAlign: 'center' }}>
              {qrCode.qr_code_url && (
                <img 
                  src={qrCode.qr_code_url} 
                  alt="QR Code" 
                  style={{ maxWidth: '100%', marginBottom: '16px' }}
                />
              )}
              <p><strong>Token:</strong> {qrCode.qr_token}</p>
              <p><strong>Expires:</strong> {new Date(qrCode.expires_at).toLocaleString()}</p>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-primary"
                onClick={() => setQrCode(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}