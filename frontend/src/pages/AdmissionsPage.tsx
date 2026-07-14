import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { Admission, AdmissionCreate, AdmissionUpdate, AdmissionsListParams, ADMISSION_STATUS_OPTIONS, TRIAGE_LEVEL_OPTIONS } from '../types'
import { get_admissions, create_admission, update_admission } from '../api-client'

export default function AdmissionsPage() {
  const [admissions, setAdmissions] = useState<Admission[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingAdmission, setEditingAdmission] = useState<Admission | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<AdmissionsListParams>({})

  const [createForm, setCreateForm] = useState<AdmissionCreate>({
    patient_id: '',
    triage_level: 'non_urgent',
    chief_complaint: '',
    ward: '',
    bed_number: '',
    assigned_nurse_id: '',
    admission_notes: '',
    estimated_los_days: undefined,
  })

  const [editForm, setEditForm] = useState<AdmissionUpdate | null>(null)

  useEffect(() => {
    loadData()
  }, [filters])

  const loadData = async () => {
    setLoading(true)
    try {
      const response = await get_admissions(filters)
      setAdmissions(response.admissions)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    }
    setLoading(false)
  }

  const handleCreate = async () => {
    try {
      const newAdmission = await create_admission(createForm)
      setAdmissions([newAdmission, ...admissions])
      setShowCreateModal(false)
      setCreateForm({
        patient_id: '',
        triage_level: 'non_urgent',
        chief_complaint: '',
        ward: '',
        bed_number: '',
        assigned_nurse_id: '',
        admission_notes: '',
        estimated_los_days: undefined,
      })
      setToast('Admission created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEdit = async () => {
    if (!editingAdmission || !editForm) return
    try {
      const updated = await update_admission(editingAdmission.id, editForm)
      setAdmissions(admissions.map(a => a.id === updated.id ? updated : a))
      setShowEditModal(false)
      setEditingAdmission(null)
      setEditForm(null)
      setToast('Admission updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openEditModal = (admission: Admission) => {
    setEditingAdmission(admission)
    setEditForm({
      status: admission.status,
      bed_number: admission.bed_number,
      assigned_nurse_id: admission.assigned_nurse_id,
      admission_notes: admission.admission_notes,
      estimated_los_days: admission.estimated_los_days,
      admitted_at: admission.admitted_at,
    })
    setShowEditModal(true)
  }

  const columns: Column<Admission>[] = [
    { key: 'admission_number', header: 'Admission #' },
    { key: 'ward', header: 'Ward' },
    { key: 'bed_number', header: 'Bed' },
    { 
      key: 'triage_level', 
      header: 'Triage',
      render: (value) => <span className={`badge badge-${value}`}>{String(value).replace('_', ' ')}</span>
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => <span className={`badge badge-${String(value).replace('_', '-')}`}>{String(value).replace('_', ' ')}</span>
    },
    { key: 'created_at', header: 'Created', render: (value) => new Date(String(value)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Admission Queue</h1>
        <p className="page-subtitle">Manage patient admissions and ward assignments</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Filters</h2>
        </div>
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="select"
                value={filters.status || ''}
                onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
              >
                <option value="">All</option>
                {ADMISSION_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Ward</label>
              <input
                type="text"
                className="input"
                placeholder="Ward name"
                value={filters.ward || ''}
                onChange={(e) => setFilters({ ...filters, ward: e.target.value || undefined })}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Actions</label>
              <div>
                <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
                  + Create Admission
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Admissions</h2>
        </div>
        <div className="card-body">
          <DataTable
            data={admissions}
            columns={columns}
            loading={loading}
            error={error}
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Create Admission</h3>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Patient ID *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.patient_id}
                  onChange={(e) => setCreateForm({ ...createForm, patient_id: e.target.value })}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Triage Level *</label>
                  <select
                    className="form-input"
                    value={createForm.triage_level}
                    onChange={(e) => setCreateForm({ ...createForm, triage_level: e.target.value as any })}
                  >
                    {TRIAGE_LEVEL_OPTIONS.map(level => (
                      <option key={level} value={level}>{level.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Ward *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.ward}
                    onChange={(e) => setCreateForm({ ...createForm, ward: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Chief Complaint</label>
                <textarea
                  className="form-input"
                  rows={3}
                  value={createForm.chief_complaint || ''}
                  onChange={(e) => setCreateForm({ ...createForm, chief_complaint: e.target.value })}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Bed Number</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.bed_number || ''}
                    onChange={(e) => setCreateForm({ ...createForm, bed_number: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated LOS (days)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={createForm.estimated_los_days || ''}
                    onChange={(e) => setCreateForm({ ...createForm, estimated_los_days: Number(e.target.value) || undefined })}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleCreate}>
                Create Admission
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Admission</h3>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-input"
                  value={editForm.status || ''}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                >
                  {ADMISSION_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Bed Number</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.bed_number || ''}
                  onChange={(e) => setEditForm({ ...editForm, bed_number: e.target.value || null })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated LOS (days)</label>
                <input
                  type="number"
                  className="form-input"
                  value={editForm.estimated_los_days || ''}
                  onChange={(e) => setEditForm({ ...editForm, estimated_los_days: Number(e.target.value) || undefined })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleEdit}>
                Update Admission
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </div>
  )
}