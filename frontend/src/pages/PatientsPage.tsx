import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_patients, create_patient, update_patient } from '../api-client'
import type { PatientResponse, PatientRequest, PatientListParams } from '../types'
import { PATIENT_STATUS_OPTIONS, GENDER_OPTIONS } from '../types'

export default function PatientsPage() {
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<PatientListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedPatient, setSelectedPatient] = useState<PatientResponse | null>(null)
  const [createForm, setCreateForm] = useState<PatientRequest>({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    gender: 'male',
    status: 'active'
  })
  const [editForm, setEditForm] = useState<PatientRequest | null>(null)

  const loadData = async (params: PatientListParams = {}) => {
    try {
      setLoading(true)
      setError(null)
      const data = await get_patients(params)
      setPatients(data.items)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newPatient = await create_patient(createForm)
      setPatients([...patients, newPatient])
      setShowCreateModal(false)
      setCreateForm({
        first_name: '',
        last_name: '',
        date_of_birth: '',
        gender: 'male',
        status: 'active'
      })
      setToast('Patient created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedPatient || !editForm) return
    try {
      const updatedPatient = await update_patient(selectedPatient.id, editForm)
      setPatients(patients.map(p => p.id === selectedPatient.id ? updatedPatient : p))
      setShowEditModal(false)
      setSelectedPatient(null)
      setEditForm(null)
      setToast('Patient updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openEditModal = (patient: PatientResponse) => {
    setSelectedPatient(patient)
    setEditForm({
      first_name: patient.first_name,
      last_name: patient.last_name,
      date_of_birth: patient.date_of_birth,
      gender: patient.gender,
      phone: patient.phone,
      email: patient.email,
      address: patient.address,
      emergency_contact: patient.emergency_contact,
      insurance_id: patient.insurance_id,
      status: patient.status
    })
    setShowEditModal(true)
  }

  const columns: Column<PatientResponse>[] = [
    { key: 'mrn', header: 'MRN' },
    { 
      key: 'first_name',
      header: 'Name',
      render: (_, row) => `${row.first_name} ${row.last_name}`
    },
    { key: 'date_of_birth', header: 'Date of Birth' },
    { 
      key: 'gender', 
      header: 'Gender',
      render: (value) => String(value).charAt(0).toUpperCase() + String(value).slice(1)
    },
    { 
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`pill pill-${value}`}>{String(value)}</span>
    },
    { key: 'phone', header: 'Phone' },
    { 
      key: 'updated_at',
      header: 'Last Updated',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
          Edit
        </button>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <p className="page-description">Manage patient records and information</p>
      </div>

      <div className="filters">
        <div className="filter-row">
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input
              type="text"
              className="filter-input"
              placeholder="Search by name or MRN..."
              value={filters.search || ''}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            />
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="filter-select"
              value={filters.status || ''}
              onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
            >
              <option value="">All</option>
              {PATIENT_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
              + Add Patient
            </button>
          </div>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      {loading ? (
        <div className="loading">Loading...</div>
      ) : (
        <DataTable data={patients} columns={columns} />
      )}

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Add New Patient</h2>
              <button className="close-btn" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={createForm.first_name}
                  onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={createForm.last_name}
                  onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth *</label>
                <input
                  type="date"
                  className="form-input"
                  required
                  value={createForm.date_of_birth}
                  onChange={(e) => setCreateForm({ ...createForm, date_of_birth: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Gender *</label>
                <select
                  className="form-select"
                  required
                  value={createForm.gender}
                  onChange={(e) => setCreateForm({ ...createForm, gender: e.target.value as any })}
                >
                  {GENDER_OPTIONS.map(gender => (
                    <option key={gender} value={gender}>{gender}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input
                  type="tel"
                  className="form-input"
                  value={createForm.phone || ''}
                  onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={createForm.email || ''}
                  onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Create Patient</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Patient</h2>
              <button className="close-btn" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={editForm.first_name}
                  onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={editForm.last_name}
                  onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status || ''}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                >
                  {PATIENT_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Update Patient</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  )
}