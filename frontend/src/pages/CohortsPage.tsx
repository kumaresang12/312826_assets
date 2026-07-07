import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_cohorts, create_cohort, update_cohort } from '../api-client'
import type { CohortResponse, CreateCohortRequest, UpdateCohortRequest } from '../types'
import { COHORT_STATUS_OPTIONS } from '../types'
import DataTable, { type Column } from '../components/DataTable'

export default function CohortsPage() {
  const navigate = useNavigate()
  const [cohorts, setCohorts] = useState<CohortResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedCohort, setSelectedCohort] = useState<CohortResponse | null>(null)
  const [createForm, setCreateForm] = useState<CreateCohortRequest>({
    name: '',
    description: '',
    enrollment_start: '',
    enrollment_end: '',
    capacity: 50
  })
  const [editForm, setEditForm] = useState<UpdateCohortRequest>({})
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    loadCohorts()
  }, [statusFilter])

  const loadCohorts = async () => {
    setLoading(true)
    try {
      const params = statusFilter && statusFilter !== 'ALL' ? { status: statusFilter as any } : {}
      const data = await get_cohorts(params)
      setCohorts(data.cohorts)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const created = await create_cohort(createForm)
      setCohorts(prev => [created, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        name: '',
        description: '',
        enrollment_start: '',
        enrollment_end: '',
        capacity: 50
      })
      setToast('Cohort created successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (cohort: CohortResponse) => {
    setSelectedCohort(cohort)
    setEditForm({
      name: cohort.name,
      description: cohort.description,
      status: cohort.status,
      enrollment_start: cohort.enrollment_start,
      enrollment_end: cohort.enrollment_end,
      capacity: cohort.capacity
    })
    setShowEditModal(true)
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedCohort) return
    setSaving(true)
    try {
      const updated = await update_cohort(selectedCohort.id, editForm)
      setCohorts(prev => prev.map(c => c.id === updated.id ? updated : c))
      setShowEditModal(false)
      setToast('Cohort updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const columns: Column<CohortResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <span className={`status-pill status-${row.status.toLowerCase()}`}>
          {row.status}
        </span>
      )
    },
    {
      key: 'enrollment_start',
      header: 'Enrollment Start',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'enrollment_end',
      header: 'Enrollment End',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    { key: 'student_count', header: 'Student Count' },
    { key: 'capacity', header: 'Capacity' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: 'var(--spacing-xs)' }}>
          <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-primary" onClick={() => navigate(`/admin-cohorts/${row.id}`)}>
            Details
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Manage Cohorts</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Cohort
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Status</option>
            {COHORT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <button className="btn btn-primary" onClick={loadCohorts}>
          Refresh
        </button>
      </div>

      <div className="card">
        <DataTable
          data={cohorts}
          columns={columns}
          loading={loading}
          emptyMessage="No cohorts found. Try adjusting your filters."
        />
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Create Cohort</h3>
              <button onClick={() => setShowCreateModal(false)} style={{ border: 'none', background: 'none' }}>×</button>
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
                    minLength={3}
                    maxLength={100}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description *</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.description}
                    onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                    required
                    minLength={10}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Enrollment Start *</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={createForm.enrollment_start}
                    onChange={(e) => setCreateForm({ ...createForm, enrollment_start: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Enrollment End *</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={createForm.enrollment_end}
                    onChange={(e) => setCreateForm({ ...createForm, enrollment_end: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Capacity *</label>
                  <input
                    type="number"
                    className="form-input"
                    min="1"
                    max="500"
                    value={createForm.capacity}
                    onChange={(e) => setCreateForm({ ...createForm, capacity: Number(e.target.value) })}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Creating...' : 'Create Cohort'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && selectedCohort && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Cohort</h3>
              <button onClick={() => setShowEditModal(false)} style={{ border: 'none', background: 'none' }}>×</button>
            </div>
            <form onSubmit={handleSaveEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.name || ''}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    minLength={3}
                    maxLength={100}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                    minLength={10}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                  >
                    <option value="">Select status</option>
                    {COHORT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Enrollment Start</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={editForm.enrollment_start ? editForm.enrollment_start.slice(0, 16) : ''}
                    onChange={(e) => setEditForm({ ...editForm, enrollment_start: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Enrollment End</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={editForm.enrollment_end ? editForm.enrollment_end.slice(0, 16) : ''}
                    onChange={(e) => setEditForm({ ...editForm, enrollment_end: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Capacity</label>
                  <input
                    type="number"
                    className="form-input"
                    min="1"
                    max="500"
                    value={editForm.capacity || ''}
                    onChange={(e) => setEditForm({ ...editForm, capacity: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: 'var(--spacing-sm)', border: 'none', background: 'none' }}>×</button>
        </div>
      )}
    </div>
  )
}