import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable from '../components/DataTable'
import type { PatientResponse, PatientRequest, PatientListParams } from '../types'
import { PATIENT_STATUS_OPTIONS, GENDER_OPTIONS } from '../types'
import { get_patients, create_patient, update_patient, delete_patient } from '../api-client'

export default function PatientsPage() {
  const navigate = useNavigate()
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingPatient, setEditingPatient] = useState<PatientResponse | null>(null)
  const [filters, setFilters] = useState<PatientListParams>({})
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 })

  const [createForm, setCreateForm] = useState<PatientRequest>({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    gender: 'male',
    phone: '',
    email: '',
    address: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    insurance_provider: '',
    insurance_number: '',
    allergies: '',
    medical_history: '',
    status: 'active'
  })

  const [editForm, setEditForm] = useState<PatientRequest | null>(null)

  const loadPatients = async (params: PatientListParams = {}) => {
    setLoading(true)
    setError(null)
    try {
      const response = await get_patients(params)
      setPatients(response.items)
      setPagination({
        page: response.page,
        pages: response.pages,
        total: response.total
      })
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
        email: '',
        address: '',
        emergency_contact_name: '',
        emergency_contact_phone: '',
        insurance_provider: '',
        insurance_number: '',
        allergies: '',
        medical_history: '',
        status: 'active'
      })
      setToast('Patient created successfully')
      setTimeout(() => setToast(null), 3000)
    } catch (err) {
      setToast((err as Error).message)
      setTimeout(() => setToast(null), 3000)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingPatient || !editForm) return
    
    try {
      const updatedPatient = await update_patient(editingPatient.id, editForm)
      setPatients(prev => prev.map(p => p.id === updatedPatient.id ? updatedPatient : p))
      setShowEditModal(false)
      setEditingPatient(null)
      setEditForm(null)
      setToast('Patient updated successfully')
      setTimeout(() => setToast(null), 3000)
    } catch (err) {
      setToast((err as Error).message)
      setTimeout(() => setToast(null), 3000)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this patient?')) return
    
    try {
      await delete_patient(id)
      setPatients(prev => prev.filter(p => p.id !== id))
      setToast('Patient deleted successfully')
      setTimeout(() => setToast(null), 3000)
    } catch (err) {
      setToast((err as Error).message)
      setTimeout(() => setToast(null), 3000)
    }
  }

  const handleEdit = (patient: PatientResponse) => {
    setEditingPatient(patient)
    setEditForm({
      first_name: patient.first_name,
      last_name: patient.last_name,
      date_of_birth: patient.date_of_birth,
      gender: patient.gender,
      phone: patient.phone,
      email: patient.email,
      address: patient.address || '',
      emergency_contact_name: patient.emergency_contact_name || '',
      emergency_contact_phone: patient.emergency_contact_phone || '',
      insurance_provider: patient.insurance_provider || '',
      insurance_number: patient.insurance_number || '',
      allergies: patient.allergies || '',
      medical_history: patient.medical_history || '',
      status: patient.status
    })
    setShowEditModal(true)
  }

  const getStatusPill = (status: string) => {
    const className = `pill pill-${status}`
    return <span className={className}>{status.charAt(0).toUpperCase() + status.slice(1)}</span>
  }

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()
  }

  const columns = [
    {
      key: 'mrn' as keyof PatientResponse,
      header: 'MRN'
    },
    {
      key: 'first_name' as keyof PatientResponse,
      header: 'Name',
      render: (value: PatientResponse[keyof PatientResponse], row: PatientResponse) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div className="avatar">
            {getInitials(row.first_name, row.last_name)}
          </div>
          {`${row.first_name} ${row.last_name}`}
        </div>
      )
    },
    {
      key: 'date_of_birth' as keyof PatientResponse,
      header: 'Date of Birth'
    },
    {
      key: 'phone' as keyof PatientResponse,
      header: 'Phone'
    },
    {
      key: 'email' as keyof PatientResponse,
      header: 'Email'
    },
    {
      key: 'status' as keyof PatientResponse,
      header: 'Status',
      render: (value: PatientResponse[keyof PatientResponse]) => getStatusPill(String(value))
    },
    {
      key: 'created_at' as keyof PatientResponse,
      header: 'Created',
      render: (value: PatientResponse[keyof PatientResponse]) => 
        new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id' as keyof PatientResponse,
      header: 'Actions',
      render: (value: PatientResponse[keyof PatientResponse], row: PatientResponse) => (
        <div className="actions">
          <button 
            className="btn btn-secondary" 
            onClick={() => navigate(`/patients/${row.id}`)}
          >
            View Details
          </button>
          <button 
            className="icon-btn" 
            onClick={() => handleEdit(row)}
            title="Edit"
          >
            ✏️
          </button>
          <button 
            className="icon-btn" 
            onClick={() => handleDelete(row.id)}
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
        <h1 className="page-title">Patients</h1>
        <button 
          className="btn btn-primary" 
          onClick={() => setShowCreateModal(true)}
        >
          + Add Patient
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search by name, MRN, or phone"
            value={filters.search || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
          />
        </div>
        
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any }))}
          >
            <option value="">All</option>
            {PATIENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <DataTable
        data={patients}
        columns={columns}
        loading={loading}
        emptyMessage="No patients found"
      />

      {pagination.pages > 1 && (
        <div className="pagination">
          <button 
            className="btn btn-secondary" 
            disabled={pagination.page === 1}
            onClick={() => setFilters(prev => ({ ...prev, page: pagination.page - 1 }))}
          >
            Previous
          </button>
          <span className="page-info">
            Page {pagination.page} of {pagination.pages} ({pagination.total} total)
          </span>
          <button 
            className="btn btn-secondary" 
            disabled={pagination.page === pagination.pages}
            onClick={() => setFilters(prev => ({ ...prev, page: pagination.page + 1 }))}
          >
            Next
          </button>
        </div>
      )}

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Create Patient</h2>
              <button 
                className="icon-btn" 
                onClick={() => setShowCreateModal(false)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.first_name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, first_name: e.target.value }))}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.last_name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, last_name: e.target.value }))}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Date of Birth *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.date_of_birth}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, date_of_birth: e.target.value }))}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select
                    className="form-input"
                    value={createForm.gender || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, gender: e.target.value as any }))}
                  >
                    {GENDER_OPTIONS.map(gender => (
                      <option key={gender} value={gender}>
                        {gender.charAt(0).toUpperCase() + gender.slice(1).replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={createForm.phone}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, phone: e.target.value }))}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={createForm.email}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.address}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, address: e.target.value }))}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Emergency Contact Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.emergency_contact_name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, emergency_contact_name: e.target.value }))}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Emergency Contact Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={createForm.emergency_contact_phone}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, emergency_contact_phone: e.target.value }))}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Insurance Provider</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.insurance_provider}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, insurance_provider: e.target.value }))}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Insurance Number</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.insurance_number}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, insurance_number: e.target.value }))}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Allergies</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.allergies}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, allergies: e.target.value }))}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Medical History</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.medical_history}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, medical_history: e.target.value }))}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-input"
                    value={createForm.status || 'active'}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    {PATIENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              
              <div className="form-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setShowCreateModal(false)}
                >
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
              <h2 className="modal-title">Edit Patient</h2>
              <button 
                className="icon-btn" 
                onClick={() => setShowEditModal(false)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.first_name}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, first_name: e.target.value } : null)}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.last_name}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, last_name: e.target.value } : null)}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Date of Birth *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.date_of_birth}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, date_of_birth: e.target.value } : null)}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select
                    className="form-input"
                    value={editForm.gender || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, gender: e.target.value as any } : null)}
                  >
                    {GENDER_OPTIONS.map(gender => (
                      <option key={gender} value={gender}>
                        {gender.charAt(0).toUpperCase() + gender.slice(1).replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={editForm.phone}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, phone: e.target.value } : null)}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={editForm.email}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, email: e.target.value } : null)}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.address}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, address: e.target.value } : null)}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Emergency Contact Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.emergency_contact_name}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, emergency_contact_name: e.target.value } : null)}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Emergency Contact Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={editForm.emergency_contact_phone}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, emergency_contact_phone: e.target.value } : null)}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Insurance Provider</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.insurance_provider}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, insurance_provider: e.target.value } : null)}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Insurance Number</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.insurance_number}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, insurance_number: e.target.value } : null)}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Allergies</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.allergies}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, allergies: e.target.value } : null)}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Medical History</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.medical_history}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, medical_history: e.target.value } : null)}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-input"
                    value={editForm.status || 'active'}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, status: e.target.value as any } : null)}
                  >
                    {PATIENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              
              <div className="form-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setShowEditModal(false)}
                >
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
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}