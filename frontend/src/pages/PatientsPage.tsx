import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_patients, create_patient, update_patient, delete_patient, get_providers } from '../api-client'
import type { PatientResponse, PatientListParams, CreatePatientRequest, UpdatePatientRequest, ProviderResponse } from '../types'
import { PATIENT_GENDER_OPTIONS, PATIENT_STATUS_OPTIONS } from '../types'

export default function PatientsPage() {
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [providers, setProviders] = useState<ProviderResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingPatient, setEditingPatient] = useState<PatientResponse | null>(null)
  const [createForm, setCreateForm] = useState<CreatePatientRequest>({
    first_name: '',
    last_name: '',
    middle_name: null,
    date_of_birth: '',
    gender: 'unknown',
    phone: null,
    email: null,
    address: null,
    emergency_contact: null,
    insurance_info: null,
    primary_provider_id: null,
    status: 'active'
  })
  const [editForm, setEditForm] = useState<UpdatePatientRequest | null>(null)
  const [searchParams, setSearchParams] = useSearchParams()
  const [filters, setFilters] = useState<PatientListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as any) || '',
    provider_id: searchParams.get('provider_id') || '',
    page: Number(searchParams.get('page')) || 1,
    page_size: 20
  })
  const navigate = useNavigate()

  const loadPatients = async (params: PatientListParams = filters) => {
    try {
      setLoading(true)
      setError(null)
      const cleanParams = Object.fromEntries(
        Object.entries(params).filter(([_, v]) => v !== '' && v !== null && v !== undefined)
      )
      const data = await get_patients(cleanParams)
      setPatients(data.patients)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadProviders = async () => {
    try {
      const data = await get_providers({ status: 'active' })
      setProviders(data.providers)
    } catch (err) {
      console.error('Failed to load providers:', err)
    }
  }

  useEffect(() => {
    loadPatients()
    loadProviders()
  }, [])

  useEffect(() => {
    loadPatients(filters)
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== '' && v !== null && v !== undefined) {
        params.set(k, String(v))
      }
    })
    setSearchParams(params)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await create_patient(createForm)
      setShowCreateModal(false)
      setCreateForm({
        first_name: '',
        last_name: '',
        middle_name: null,
        date_of_birth: '',
        gender: 'unknown',
        phone: null,
        email: null,
        address: null,
        emergency_contact: null,
        insurance_info: null,
        primary_provider_id: null,
        status: 'active'
      })
      setToast('Patient created successfully')
      loadPatients()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingPatient || !editForm) return
    try {
      await update_patient(editingPatient.id, editForm)
      setShowEditModal(false)
      setEditingPatient(null)
      setEditForm(null)
      setToast('Patient updated successfully')
      loadPatients()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (patient: PatientResponse) => {
    if (!window.confirm(`Are you sure you want to delete patient ${patient.first_name} ${patient.last_name}?`)) {
      return
    }
    try {
      await delete_patient(patient.id)
      setToast('Patient deleted successfully')
      loadPatients()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = (patient: PatientResponse) => {
    setEditingPatient(patient)
    setEditForm({
      first_name: patient.first_name,
      last_name: patient.last_name,
      middle_name: patient.middle_name,
      date_of_birth: patient.date_of_birth,
      gender: patient.gender,
      phone: patient.phone,
      email: patient.email,
      address: patient.address,
      emergency_contact: patient.emergency_contact,
      insurance_info: patient.insurance_info,
      primary_provider_id: patient.primary_provider_id,
      status: patient.status
    })
    setShowEditModal(true)
  }

  const getStatusPill = (status: string) => {
    switch (status) {
      case 'active': return <span className="status-pill status-active">Active</span>
      case 'inactive': return <span className="status-pill status-inactive">Inactive</span>
      case 'deceased': return <span className="status-pill status-deceased">Deceased</span>
      default: return <span className="status-pill status-inactive">{status}</span>
    }
  }

  const getGenderDisplay = (gender: string) => {
    switch (gender) {
      case 'male': return 'M'
      case 'female': return 'F'
      case 'other': return 'O'
      default: return '?'
    }
  }

  const columns: Column<PatientResponse>[] = [
    { key: 'mrn', header: 'MRN' },
    {
      key: 'first_name',
      header: 'Full Name',
      render: (_, row) => `${row.first_name} ${row.last_name}`
    },
    { key: 'age', header: 'Age' },
    {
      key: 'gender',
      header: 'Gender',
      render: (value) => getGenderDisplay(String(value))
    },
    { key: 'phone', header: 'Phone' },
    { key: 'primary_provider_name', header: 'Primary Provider' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => getStatusPill(String(value))
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            className="btn btn-sm btn-primary"
            onClick={() => navigate(`/patients/${row.id}`)}
          >
            View Details
          </button>
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => handleEdit(row)}
          >
            Edit
          </button>
          <button
            className="btn btn-sm btn-danger"
            onClick={() => handleDelete(row)}
          >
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
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => loadPatients()}>
            Refresh
          </button>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Add Patient
          </button>
        </div>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Filters</h3>
        </div>
        <div className="card-content">
          <div className="filters">
            <div className="form-group">
              <label className="form-label">Search</label>
              <input
                type="text"
                className="form-input"
                placeholder="Search by name or MRN"
                value={filters.search || ''}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="form-select"
                value={filters.status || ''}
                onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
              >
                <option value="">All</option>
                {PATIENT_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Provider</label>
              <select
                className="form-select"
                value={filters.provider_id || ''}
                onChange={(e) => setFilters({ ...filters, provider_id: e.target.value })}
              >
                <option value="">All Providers</option>
                {providers.map(provider => (
                  <option key={provider.id} value={provider.id}>{provider.full_name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Patient Records</h3>
        </div>
        <div className="card-content">
          {loading ? (
            <div className="loading">Loading patients...</div>
          ) : (
            <DataTable data={patients} columns={columns} />
          )}
        </div>
      </div>

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Add New Patient</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid">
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
                    <label className="form-label">Middle Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.middle_name || ''}
                      onChange={(e) => setCreateForm({ ...createForm, middle_name: e.target.value || null })}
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
                      {PATIENT_GENDER_OPTIONS.map(gender => (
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
                      onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="form-input"
                      value={createForm.email || ''}
                      onChange={(e) => setCreateForm({ ...createForm, email: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Address</label>
                    <textarea
                      className="form-textarea"
                      value={createForm.address || ''}
                      onChange={(e) => setCreateForm({ ...createForm, address: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Emergency Contact</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.emergency_contact || ''}
                      onChange={(e) => setCreateForm({ ...createForm, emergency_contact: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Insurance Info</label>
                    <textarea
                      className="form-textarea"
                      value={createForm.insurance_info || ''}
                      onChange={(e) => setCreateForm({ ...createForm, insurance_info: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Primary Provider</label>
                    <select
                      className="form-select"
                      value={createForm.primary_provider_id || ''}
                      onChange={(e) => setCreateForm({ ...createForm, primary_provider_id: e.target.value || null })}
                    >
                      <option value="">Select Provider</option>
                      {providers.map(provider => (
                        <option key={provider.id} value={provider.id}>{provider.full_name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={createForm.status}
                      onChange={(e) => setCreateForm({ ...createForm, status: e.target.value as any })}
                    >
                      {PATIENT_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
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

      {showEditModal && editForm && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Patient</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid">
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
                    <label className="form-label">Middle Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.middle_name || ''}
                      onChange={(e) => setEditForm({ ...editForm, middle_name: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth *</label>
                    <input
                      type="date"
                      className="form-input"
                      required
                      value={editForm.date_of_birth}
                      onChange={(e) => setEditForm({ ...editForm, date_of_birth: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Gender *</label>
                    <select
                      className="form-select"
                      required
                      value={editForm.gender}
                      onChange={(e) => setEditForm({ ...editForm, gender: e.target.value as any })}
                    >
                      {PATIENT_GENDER_OPTIONS.map(gender => (
                        <option key={gender} value={gender}>{gender}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={editForm.phone || ''}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="form-input"
                      value={editForm.email || ''}
                      onChange={(e) => setEditForm({ ...editForm, email: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Address</label>
                    <textarea
                      className="form-textarea"
                      value={editForm.address || ''}
                      onChange={(e) => setEditForm({ ...editForm, address: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Emergency Contact</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.emergency_contact || ''}
                      onChange={(e) => setEditForm({ ...editForm, emergency_contact: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Insurance Info</label>
                    <textarea
                      className="form-textarea"
                      value={editForm.insurance_info || ''}
                      onChange={(e) => setEditForm({ ...editForm, insurance_info: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Primary Provider</label>
                    <select
                      className="form-select"
                      value={editForm.primary_provider_id || ''}
                      onChange={(e) => setEditForm({ ...editForm, primary_provider_id: e.target.value || null })}
                    >
                      <option value="">Select Provider</option>
                      {providers.map(provider => (
                        <option key={provider.id} value={provider.id}>{provider.full_name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={editForm.status}
                      onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                    >
                      {PATIENT_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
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
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  )
}