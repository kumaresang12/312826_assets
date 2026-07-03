import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_patients, create_patient, update_patient } from '../api-client'
import { INSURANCE_STATUS_OPTIONS } from '../types'
import type { PatientResponse, PatientListParams, CreatePatientInput, UpdatePatientInput, InsuranceStatus } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function PatientsPage() {
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<PatientListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingPatient, setEditingPatient] = useState<PatientResponse | null>(null)
  const [createForm, setCreateForm] = useState<CreatePatientInput>({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    ssn: '',
    phone: '',
    email: '',
    address: '',
    insurance_provider: '',
    insurance_policy_number: '',
    insurance_status: 'pending'
  })
  const [editForm, setEditForm] = useState<UpdatePatientInput | null>(null)
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)
  const navigate = useNavigate()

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
    setLoading(true)
    try {
      const data = await get_patients(filters)
      setPatients(data.data)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce)
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined }))
    }, 300)
    setSearchDebounce(timer)
  }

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
        ssn: '',
        phone: '',
        email: '',
        address: '',
        insurance_provider: '',
        insurance_policy_number: '',
        insurance_status: 'pending'
      })
      setToast('Patient created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingPatient || !editForm) return
    try {
      const updatedPatient = await update_patient(editingPatient.id, editForm)
      setPatients(prev => prev.map(p => p.id === editingPatient.id ? updatedPatient : p))
      setEditingPatient(null)
      setEditForm(null)
      setToast('Patient updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleStatusUpdate = async (patient: PatientResponse, newStatus: InsuranceStatus) => {
    try {
      const updatedPatient = await update_patient(patient.id, { ...patient, insurance_status: newStatus })
      setPatients(prev => prev.map(p => p.id === patient.id ? updatedPatient : p))
      setToast('Insurance status updated')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const columns: Column<PatientResponse>[] = [
    {
      key: 'patient_number',
      header: 'Patient #',
      render: (value) => <span className="monospace">{value}</span>
    },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'insurance_provider', header: 'Insurance Provider' },
    {
      key: 'insurance_status',
      header: 'Status',
      render: (value, row) => (
        <select
          className={`pill ${value}`}
          value={value as string}
          onChange={(e) => handleStatusUpdate(row, e.target.value as InsuranceStatus)}
        >
          {INSURANCE_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(value as string).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            className="btn btn-sm"
            onClick={() => {
              setEditingPatient(row)
              setEditForm(row)
            }}
          >
            Edit
          </button>
          <button
            className="btn btn-sm btn-primary"
            onClick={() => navigate(`/patients/${row.id}`)}
          >
            View Details
          </button>
        </div>
      )
    }
  ]

  return (
    <>
      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search patients..."
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Insurance Status</label>
          <select
            className="select"
            value={filters.insurance_status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, insurance_status: e.target.value as InsuranceStatus || undefined }))}
          >
            <option value="">All</option>
            {INSURANCE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Patient
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Patients</h3>
        </div>
        <div className="card-content" style={{ padding: 0 }}>
          {loading ? (
            <div className="loading">Loading patients...</div>
          ) : (
            <DataTable data={patients} columns={columns} />
          )}
        </div>
      </div>

      {showCreateModal && (
        <div className="modal" onClick={(e) => e.target === e.currentTarget && setShowCreateModal(false)}>
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Add New Patient</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <form className="form" onSubmit={handleCreateSubmit}>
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
                  <label className="form-label required">SSN</label>
                  <input
                    type="text"
                    className="input"
                    required
                    value={createForm.ssn}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, ssn: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="input"
                    value={createForm.phone}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="input"
                    value={createForm.email}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea
                    className="textarea"
                    value={createForm.address}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, address: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Insurance Provider</label>
                  <input
                    type="text"
                    className="input"
                    value={createForm.insurance_provider}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, insurance_provider: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Insurance Policy Number</label>
                  <input
                    type="text"
                    className="input"
                    value={createForm.insurance_policy_number}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, insurance_policy_number: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Insurance Status</label>
                  <select
                    className="select"
                    value={createForm.insurance_status}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, insurance_status: e.target.value as InsuranceStatus }))}
                  >
                    {INSURANCE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-actions">
                  <button type="button" className="btn" onClick={() => setShowCreateModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Create Patient</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {editingPatient && editForm && (
        <div className="modal" onClick={(e) => e.target === e.currentTarget && setEditingPatient(null)}>
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Patient</h3>
              <button className="modal-close" onClick={() => setEditingPatient(null)}>×</button>
            </div>
            <div className="modal-body">
              <form className="form" onSubmit={handleEditSubmit}>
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
                  <label className="form-label required">SSN</label>
                  <input
                    type="text"
                    className="input"
                    required
                    value={editForm.ssn}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, ssn: e.target.value } : null)}
                  />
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
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea
                    className="textarea"
                    value={editForm.address || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, address: e.target.value } : null)}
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
                  <label className="form-label">Insurance Policy Number</label>
                  <input
                    type="text"
                    className="input"
                    value={editForm.insurance_policy_number || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, insurance_policy_number: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Insurance Status</label>
                  <select
                    className="select"
                    value={editForm.insurance_status}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, insurance_status: e.target.value as InsuranceStatus } : null)}
                  >
                    {INSURANCE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-actions">
                  <button type="button" className="btn" onClick={() => setEditingPatient(null)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Update Patient</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  )
}