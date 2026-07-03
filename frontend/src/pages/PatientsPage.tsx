import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import type { PatientResponse, PatientRequest, PatientListParams, PatientStatus } from '../types'
import { PATIENT_STATUS_OPTIONS } from '../types'
import { get_patients, create_patient, update_patient } from '../api-client'

export default function PatientsPage() {
  const navigate = useNavigate()
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<PatientListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingPatient, setEditingPatient] = useState<PatientResponse | null>(null)
  const [formData, setFormData] = useState<PatientRequest>({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    mrn: '',
    phone: null,
    email: null,
    address: null,
    emergency_contact: null,
    insurance_info: null,
    status: 'active'
  })
  const [toast, setToast] = useState<string | null>(null)
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)

  const loadData = async (params: PatientListParams = {}) => {
    setLoading(true)
    setError(null)
    try {
      const response = await get_patients(params)
      setPatients(response.patients)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof PatientListParams, value: string) => {
    if (debounce) clearTimeout(debounce)
    
    const newDebounce = setTimeout(() => {
      setFilters(prev => ({
        ...prev,
        [key]: value === '' ? undefined : value
      }))
    }, 300)
    
    setDebounce(newDebounce)
  }

  const handleStatusChange = (value: string) => {
    setFilters(prev => ({
      ...prev,
      status: value === 'all' ? undefined : value as PatientStatus
    }))
  }

  const openCreateModal = () => {
    setEditingPatient(null)
    setFormData({
      first_name: '',
      last_name: '',
      date_of_birth: '',
      mrn: '',
      phone: null,
      email: null,
      address: null,
      emergency_contact: null,
      insurance_info: null,
      status: 'active'
    })
    setShowModal(true)
  }

  const openEditModal = (patient: PatientResponse) => {
    setEditingPatient(patient)
    setFormData({
      first_name: patient.first_name,
      last_name: patient.last_name,
      date_of_birth: patient.date_of_birth,
      mrn: patient.mrn,
      phone: patient.phone,
      email: patient.email,
      address: patient.address,
      emergency_contact: patient.emergency_contact,
      insurance_info: patient.insurance_info,
      status: patient.status
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (editingPatient) {
        const updated = await update_patient(editingPatient.id, formData)
        setPatients(prev => prev.map(p => p.id === updated.id ? updated : p))
        setToast('Patient updated successfully')
      } else {
        const created = await create_patient(formData)
        setPatients(prev => [created, ...prev])
        setToast('Patient created successfully')
      }
      setShowModal(false)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const updateStatus = async (patient: PatientResponse, status: PatientStatus) => {
    try {
      const updated = await update_patient(patient.id, { ...patient, status })
      setPatients(prev => prev.map(p => p.id === updated.id ? updated : p))
      setToast('Status updated')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const columns: Column<PatientResponse>[] = [
    { key: 'mrn', header: 'MRN' },
    { 
      key: 'first_name', 
      header: 'Name',
      render: (_, row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div className="avatar">
            {row.first_name.charAt(0)}{row.last_name.charAt(0)}
          </div>
          {row.first_name} {row.last_name}
        </div>
      )
    },
    { key: 'date_of_birth', header: 'Date of Birth' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value, row) => (
        <select 
          className={`status-pill status-${value}`}
          value={String(value)}
          onChange={(e) => updateStatus(row, e.target.value as PatientStatus)}
        >
          {PATIENT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    { key: 'phone', header: 'Phone' },
    { 
      key: 'created_at', 
      header: 'Created At',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">
            ✏️
          </button>
          <button className="btn btn-secondary" onClick={() => navigate(`/patients/${row.id}`)}>
            Details
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Patient
        </button>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                className="input"
                placeholder="Search patients..."
                onChange={(e) => handleFilterChange('search', e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select className="select" onChange={(e) => handleStatusChange(e.target.value)}>
                <option value="all">All Statuses</option>
                {PATIENT_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <button className="btn btn-secondary" onClick={() => loadData(filters)}>
              🔄 Refresh
            </button>
          </div>

          <DataTable
            data={patients}
            columns={columns}
            loading={loading}
            error={error}
            emptyMessage="No patients found"
          />
        </div>
      </div>

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingPatient ? 'Edit Patient' : 'Add Patient'}
              </h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name <span className="required">*</span></label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.first_name}
                      onChange={(e) => setFormData(prev => ({ ...prev, first_name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name <span className="required">*</span></label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.last_name}
                      onChange={(e) => setFormData(prev => ({ ...prev, last_name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth <span className="required">*</span></label>
                    <input
                      type="date"
                      className="form-input"
                      value={formData.date_of_birth}
                      onChange={(e) => setFormData(prev => ({ ...prev, date_of_birth: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">MRN <span className="required">*</span></label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.mrn}
                      onChange={(e) => setFormData(prev => ({ ...prev, mrn: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.phone ?? ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="form-input"
                      value={formData.email ?? ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Address</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.address ?? ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Emergency Contact</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.emergency_contact ?? ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, emergency_contact: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Insurance Info</label>
                    <textarea
                      className="form-textarea"
                      value={formData.insurance_info ?? ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, insurance_info: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={formData.status}
                      onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as PatientStatus }))}
                    >
                      {PATIENT_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}