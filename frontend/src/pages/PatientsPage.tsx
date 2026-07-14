import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { Patient, PatientCreate, PatientUpdate, PatientsListParams, GENDER_OPTIONS, PATIENT_STATUS_OPTIONS } from '../types'
import { get_patients, create_patient, update_patient } from '../api-client'

export default function PatientsPage() {
  const [patients, setPatients] = useState<Patient[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<PatientsListParams>({})

  const [createForm, setCreateForm] = useState<PatientCreate>({
    legal_name: '',
    date_of_birth: '',
    gender: 'male',
    phone: '',
    email: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    zip_code: '',
    insurance_provider: '',
    insurance_id: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
  })

  const [editForm, setEditForm] = useState<PatientUpdate | null>(null)

  useEffect(() => {
    loadData()
  }, [filters])

  const loadData = async () => {
    setLoading(true)
    try {
      const response = await get_patients(filters)
      setPatients(response.patients)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    }
    setLoading(false)
  }

  const handleCreate = async () => {
    try {
      const newPatient = await create_patient(createForm)
      setPatients([newPatient, ...patients])
      setShowCreateModal(false)
      setCreateForm({
        legal_name: '',
        date_of_birth: '',
        gender: 'male',
        phone: '',
        email: '',
        address_line1: '',
        address_line2: '',
        city: '',
        state: '',
        zip_code: '',
        insurance_provider: '',
        insurance_id: '',
        emergency_contact_name: '',
        emergency_contact_phone: '',
      })
      setToast('Patient created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEdit = async () => {
    if (!editingPatient || !editForm) return
    try {
      const updated = await update_patient(editingPatient.id, editForm)
      setPatients(patients.map(p => p.id === updated.id ? updated : p))
      setShowEditModal(false)
      setEditingPatient(null)
      setEditForm(null)
      setToast('Patient updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openEditModal = (patient: Patient) => {
    setEditingPatient(patient)
    setEditForm({
      phone: patient.phone,
      email: patient.email,
      address_line1: patient.address_line1,
      address_line2: patient.address_line2,
      city: patient.city,
      state: patient.state,
      zip_code: patient.zip_code,
      insurance_provider: patient.insurance_provider,
      insurance_id: patient.insurance_id,
      emergency_contact_name: patient.emergency_contact_name,
      emergency_contact_phone: patient.emergency_contact_phone,
    })
    setShowEditModal(true)
  }

  const columns: Column<Patient>[] = [
    { key: 'mrn', header: 'MRN' },
    { key: 'legal_name', header: 'Name' },
    { key: 'date_of_birth', header: 'DOB' },
    { key: 'phone', header: 'Phone' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => <span className={`badge badge-${value}`}>{String(value)}</span>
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
        <h1 className="page-title">Patient Registry</h1>
        <p className="page-subtitle">Manage patient records and demographics</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Filters</h2>
        </div>
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                className="input"
                placeholder="Name, MRN, or phone"
                value={filters.search || ''}
                onChange={(e) => setFilters({ ...filters, search: e.target.value || undefined })}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="select"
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
              <label className="filter-label">Actions</label>
              <div>
                <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
                  + Register Patient
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Patients</h2>
        </div>
        <div className="card-body">
          <DataTable
            data={patients}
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
              <h3 className="modal-title">Register New Patient</h3>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Legal Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.legal_name}
                    onChange={(e) => setCreateForm({ ...createForm, legal_name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.date_of_birth}
                    onChange={(e) => setCreateForm({ ...createForm, date_of_birth: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Gender *</label>
                  <select
                    className="form-input"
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
              <div className="form-group">
                <label className="form-label">Address Line 1</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.address_line1 || ''}
                  onChange={(e) => setCreateForm({ ...createForm, address_line1: e.target.value })}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.city || ''}
                    onChange={(e) => setCreateForm({ ...createForm, city: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">State</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.state || ''}
                    onChange={(e) => setCreateForm({ ...createForm, state: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Insurance Provider</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.insurance_provider || ''}
                    onChange={(e) => setCreateForm({ ...createForm, insurance_provider: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Insurance ID</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.insurance_id || ''}
                    onChange={(e) => setCreateForm({ ...createForm, insurance_id: e.target.value })}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleCreate}>
                Create Patient
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Patient</h3>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={editForm.phone || ''}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={editForm.email || ''}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Address Line 1</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.address_line1 || ''}
                  onChange={(e) => setEditForm({ ...editForm, address_line1: e.target.value || null })}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.city || ''}
                    onChange={(e) => setEditForm({ ...editForm, city: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">State</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.state || ''}
                    onChange={(e) => setEditForm({ ...editForm, state: e.target.value || null })}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleEdit}>
                Update Patient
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