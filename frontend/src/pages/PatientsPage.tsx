import { useState, useEffect } from 'react'
import DataTable from '../components/DataTable'
import { get_patients, create_patient, update_patient } from '../api-client'
import type { PatientResponse, PatientRequest, PatientUpdateRequest, PatientListParams } from '../types'
import { PATIENT_STATUS_OPTIONS, GENDER_OPTIONS } from '../types'

export default function PatientsPage() {
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingPatient, setEditingPatient] = useState<PatientResponse | null>(null)
  const [filters, setFilters] = useState<PatientListParams>({})

  const [createForm, setCreateForm] = useState<PatientRequest>({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    gender: 'male',
    phone: '',
    email: ''
  })

  const [editForm, setEditForm] = useState<PatientUpdateRequest | null>(null)

  const loadPatients = async (filterParams: PatientListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_patients(filterParams)
      setPatients(response.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPatients(filters)
  }, [filters])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newPatient = await create_patient(createForm)
      setPatients(prev => [newPatient, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        first_name: '',
        last_name: '',
        date_of_birth: '',
        gender: 'male',
        phone: '',
        email: ''
      })
      setToast('Patient created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingPatient || !editForm) return
    try {
      const updatedPatient = await update_patient(editingPatient.id, editForm)
      setPatients(prev => prev.map(p => p.id === updatedPatient.id ? updatedPatient : p))
      setEditingPatient(null)
      setEditForm(null)
      setToast('Patient updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const startEdit = (patient: PatientResponse) => {
    setEditingPatient(patient)
    setEditForm({
      first_name: patient.first_name,
      last_name: patient.last_name,
      phone: patient.phone,
      email: patient.email,
      address: patient.address || '',
      emergency_contact_name: patient.emergency_contact_name || '',
      emergency_contact_phone: patient.emergency_contact_phone || '',
      insurance_provider: patient.insurance_provider || '',
      insurance_policy_number: patient.insurance_policy_number || '',
      medical_history: patient.medical_history || '',
      status: patient.status
    })
  }

  const columns = [
    { key: 'patient_number' as keyof PatientResponse, header: 'Patient #' },
    { key: 'first_name' as keyof PatientResponse, header: 'First Name' },
    { key: 'last_name' as keyof PatientResponse, header: 'Last Name' },
    { 
      key: 'date_of_birth' as keyof PatientResponse, 
      header: 'Date of Birth',
      render: (value: PatientResponse[keyof PatientResponse]) => 
        new Date(String(value)).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
    },
    { key: 'phone' as keyof PatientResponse, header: 'Phone' },
    { key: 'email' as keyof PatientResponse, header: 'Email' },
    { 
      key: 'status' as keyof PatientResponse, 
      header: 'Status',
      render: (value: PatientResponse[keyof PatientResponse]) => (
        <span className={`status-pill status-${value}`}>
          {String(value).charAt(0).toUpperCase() + String(value).slice(1)}
        </span>
      )
    },
    { 
      key: 'created_at' as keyof PatientResponse, 
      header: 'Created',
      render: (value: PatientResponse[keyof PatientResponse]) => 
        new Date(String(value)).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
    },
    {
      key: 'id' as keyof PatientResponse,
      header: 'Actions',
      render: (_: PatientResponse[keyof PatientResponse], row: PatientResponse) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => startEdit(row)}>
            Edit
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <p className="page-subtitle">Manage patient records and information</p>
      </div>

      {error && (
        <div className="error">
          {error}
        </div>
      )}

      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input
              type="text"
              className="input"
              placeholder="Search patients..."
              value={filters.search || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
            />
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="select"
              value={filters.status || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
            >
              <option value="">All</option>
              {PATIENT_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
              + Add Patient
            </button>
          </div>
        </div>

        <DataTable
          data={patients}
          columns={columns}
          loading={loading}
          emptyMessage="No patients found"
        />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add New Patient</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleCreateSubmit}>
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={createForm.first_name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, first_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={createForm.last_name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, last_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth *</label>
                  <input
                    type="date"
                    className="form-control"
                    value={createForm.date_of_birth}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, date_of_birth: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender *</label>
                  <select
                    className="form-control"
                    value={createForm.gender}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, gender: e.target.value as 'male' | 'female' | 'other' }))}
                    required
                  >
                    {GENDER_OPTIONS.map(gender => (
                      <option key={gender} value={gender}>
                        {gender.charAt(0).toUpperCase() + gender.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input
                    type="tel"
                    className="form-control"
                    value={createForm.phone}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, phone: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-control"
                    value={createForm.email}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea
                    className="form-control textarea"
                    value={createForm.address || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, address: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={createForm.emergency_contact_name || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, emergency_contact_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Phone</label>
                  <input
                    type="tel"
                    className="form-control"
                    value={createForm.emergency_contact_phone || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, emergency_contact_phone: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Insurance Provider</label>
                  <input
                    type="text"
                    className="form-control"
                    value={createForm.insurance_provider || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, insurance_provider: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Insurance Policy Number</label>
                  <input
                    type="text"
                    className="form-control"
                    value={createForm.insurance_policy_number || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, insurance_policy_number: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Medical History</label>
                  <textarea
                    className="form-control textarea"
                    value={createForm.medical_history || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, medical_history: e.target.value }))}
                  />
                </div>
                <div className="form-actions">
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
        </div>
      )}

      {editingPatient && editForm && (
        <div className="modal-overlay" onClick={() => setEditingPatient(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Patient</h2>
              <button className="modal-close" onClick={() => setEditingPatient(null)}>×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleEditSubmit}>
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editForm.first_name || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, first_name: e.target.value }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editForm.last_name || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, last_name: e.target.value }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-control"
                    value={editForm.phone || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, phone: e.target.value }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-control"
                    value={editForm.email || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, email: e.target.value }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-control"
                    value={editForm.status || 'active'}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, status: e.target.value as 'active' | 'inactive' | 'deceased' }) : null)}
                  >
                    {PATIENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea
                    className="form-control textarea"
                    value={editForm.address || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, address: e.target.value }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Medical History</label>
                  <textarea
                    className="form-control textarea"
                    value={editForm.medical_history || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, medical_history: e.target.value }) : null)}
                  />
                </div>
                <div className="form-actions">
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
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button className="modal-close" onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  )
}