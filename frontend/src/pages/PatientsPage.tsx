import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { PatientResponse, PatientListParams, CreatePatientRequest, UpdatePatientRequest, GENDER_OPTIONS, PATIENT_STATUS_OPTIONS } from '../types'
import { get_patients, create_patient, update_patient, delete_patient } from '../api-client'

function PatientsPage() {
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<PatientListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingPatient, setEditingPatient] = useState<PatientResponse | null>(null)
  const [createForm, setCreateForm] = useState<CreatePatientRequest>({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    gender: 'male',
    status: 'active'
  })
  const [editForm, setEditForm] = useState<UpdatePatientRequest | null>(null)
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    loadPatients()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadPatients = async () => {
    try {
      setLoading(true)
      const response = await get_patients(filters)
      setPatients(response.patients)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce)
    setSearchDebounce(setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value }))
    }, 300))
  }

  const handleStatusFilter = (status: string) => {
    setFilters(prev => ({ ...prev, status: status === 'all' ? undefined : status }))
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newPatient = await create_patient(createForm)
      setPatients(prev => [...prev, newPatient])
      setShowCreateModal(false)
      setCreateForm({
        first_name: '',
        last_name: '',
        date_of_birth: '',
        gender: 'male',
        status: 'active'
      })
      setToast('Patient created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingPatient || !editForm) return
    try {
      const updatedPatient = await update_patient(editingPatient.id, editForm)
      setPatients(prev => prev.map(p => p.id === editingPatient.id ? updatedPatient : p))
      setEditingPatient(null)
      setEditForm(null)
      setToast('Patient updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (patient: PatientResponse) => {
    if (!window.confirm(`Delete patient ${patient.first_name} ${patient.last_name}?`)) return
    try {
      await delete_patient(patient.id)
      setPatients(prev => prev.filter(p => p.id !== patient.id))
      setToast('Patient deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleStatusUpdate = async (patient: PatientResponse, newStatus: string) => {
    try {
      const updatedPatient = await update_patient(patient.id, { ...patient, status: newStatus as any })
      setPatients(prev => prev.map(p => p.id === patient.id ? updatedPatient : p))
      setToast('Patient status updated')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (patient: PatientResponse) => {
    setEditingPatient(patient)
    setEditForm(patient)
  }

  const columns: Column<PatientResponse>[] = [
    { key: 'mrn', header: 'MRN' },
    {
      key: 'first_name',
      header: 'Full Name',
      render: (_, row) => `${row.first_name} ${row.last_name}`
    },
    { key: 'date_of_birth', header: 'Date of Birth' },
    {
      key: 'gender',
      header: 'Gender',
      render: (value) => String(value).charAt(0).toUpperCase() + String(value).slice(1)
    },
    { key: 'phone', header: 'Phone' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          className={`status-pill status-${value}`}
          value={String(value)}
          onChange={(e) => handleStatusUpdate(row, e.target.value)}
        >
          {PATIENT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    {
      key: 'updated_at',
      header: 'Last Updated',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row)}>
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Patient
        </button>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search patients..."
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" onChange={(e) => handleStatusFilter(e.target.value)}>
            <option value="all">All</option>
            {PATIENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        data={patients}
        columns={columns}
        loading={loading}
        emptyMessage="No patients found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Patient</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label required">First Name</label>
                    <input
                      type="text"
                      className="input"
                      required
                      value={createForm.first_name}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, first_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Last Name</label>
                    <input
                      type="text"
                      className="input"
                      required
                      value={createForm.last_name}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, last_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">MRN</label>
                    <input
                      type="text"
                      className="input"
                      value={createForm.mrn || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, mrn: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Date of Birth</label>
                    <input
                      type="date"
                      className="input"
                      required
                      value={createForm.date_of_birth}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, date_of_birth: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Gender</label>
                    <select
                      className="select"
                      required
                      value={createForm.gender}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, gender: e.target.value as any }))}
                    >
                      {GENDER_OPTIONS.map(gender => (
                        <option key={gender} value={gender}>{gender}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="select"
                      value={createForm.status}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, status: e.target.value as any }))}
                    >
                      {PATIENT_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      className="input"
                      value={createForm.phone || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, phone: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="input"
                      value={createForm.email || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Address</label>
                    <input
                      type="text"
                      className="input"
                      value={createForm.address || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, address: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Name</label>
                    <input
                      type="text"
                      className="input"
                      value={createForm.emergency_contact_name || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, emergency_contact_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Phone</label>
                    <input
                      type="tel"
                      className="input"
                      value={createForm.emergency_contact_phone || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, emergency_contact_phone: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Insurance Provider</label>
                    <input
                      type="text"
                      className="input"
                      value={createForm.insurance_provider || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, insurance_provider: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Insurance ID</label>
                    <input
                      type="text"
                      className="input"
                      value={createForm.insurance_id || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, insurance_id: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Patient
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingPatient && editForm && (
        <div className="modal-overlay" onClick={() => setEditingPatient(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Patient</h2>
              <button className="modal-close" onClick={() => setEditingPatient(null)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label required">First Name</label>
                    <input
                      type="text"
                      className="input"
                      required
                      value={editForm.first_name}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, first_name: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Last Name</label>
                    <input
                      type="text"
                      className="input"
                      required
                      value={editForm.last_name}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, last_name: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">MRN</label>
                    <input
                      type="text"
                      className="input"
                      value={editForm.mrn || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, mrn: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Date of Birth</label>
                    <input
                      type="date"
                      className="input"
                      required
                      value={editForm.date_of_birth}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, date_of_birth: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Gender</label>
                    <select
                      className="select"
                      required
                      value={editForm.gender}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, gender: e.target.value as any } : null)}
                    >
                      {GENDER_OPTIONS.map(gender => (
                        <option key={gender} value={gender}>{gender}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="select"
                      value={editForm.status}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, status: e.target.value as any } : null)}
                    >
                      {PATIENT_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      className="input"
                      value={editForm.phone || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, phone: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="input"
                      value={editForm.email || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, email: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Address</label>
                    <input
                      type="text"
                      className="input"
                      value={editForm.address || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, address: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Name</label>
                    <input
                      type="text"
                      className="input"
                      value={editForm.emergency_contact_name || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, emergency_contact_name: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Phone</label>
                    <input
                      type="tel"
                      className="input"
                      value={editForm.emergency_contact_phone || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, emergency_contact_phone: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Insurance Provider</label>
                    <input
                      type="text"
                      className="input"
                      value={editForm.insurance_provider || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, insurance_provider: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Insurance ID</label>
                    <input
                      type="text"
                      className="input"
                      value={editForm.insurance_id || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, insurance_id: e.target.value } : null)}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingPatient(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Patient
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}

export default PatientsPage