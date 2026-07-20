import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_patients, create_patient, update_patient } from '../api-client'
import type { PatientResponse, PatientListParams, CreatePatientInput, UpdatePatientInput } from '../types'
import { GENDER_OPTIONS, ADMISSION_STATUS_OPTIONS } from '../types'

export default function PatientsPage() {
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editingPatient, setEditingPatient] = useState<PatientResponse | null>(null)
  const [filters, setFilters] = useState<PatientListParams>({})
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)
  const [form, setForm] = useState<CreatePatientInput>({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    gender: 'male',
    phone: '',
    email: null,
    address: null,
    emergency_contact_name: null,
    emergency_contact_phone: null,
    insurance_provider: null,
    insurance_number: null,
    room_number: null,
    admission_status: 'active'
  })

  const loadData = async (params: PatientListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_patients(params)
      setPatients(response.patients)
      setError(null)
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
    
    const timer = setTimeout(() => {
      setFilters(prev => ({
        ...prev,
        [key]: value === '' ? undefined : value
      }))
    }, 300)
    
    setDebounce(timer)
  }

  const handleStatusFilter = (status: string) => {
    setFilters(prev => ({
      ...prev,
      status: status === 'all' ? undefined : status as any
    }))
  }

  const openCreateModal = () => {
    setEditingPatient(null)
    setForm({
      first_name: '',
      last_name: '',
      date_of_birth: '',
      gender: 'male',
      phone: '',
      email: null,
      address: null,
      emergency_contact_name: null,
      emergency_contact_phone: null,
      insurance_provider: null,
      insurance_number: null,
      room_number: null,
      admission_status: 'active'
    })
    setShowModal(true)
  }

  const openEditModal = (patient: PatientResponse) => {
    setEditingPatient(patient)
    setForm({
      first_name: patient.first_name,
      last_name: patient.last_name,
      date_of_birth: patient.date_of_birth,
      gender: patient.gender,
      phone: patient.phone,
      email: patient.email,
      address: patient.address,
      emergency_contact_name: patient.emergency_contact_name,
      emergency_contact_phone: patient.emergency_contact_phone,
      insurance_provider: patient.insurance_provider,
      insurance_number: patient.insurance_number,
      room_number: patient.room_number,
      admission_status: patient.admission_status ?? 'active'
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const data: UpdatePatientInput = {
        ...form,
        email: form.email || null,
        address: form.address || null,
        emergency_contact_name: form.emergency_contact_name || null,
        emergency_contact_phone: form.emergency_contact_phone || null,
        insurance_provider: form.insurance_provider || null,
        insurance_number: form.insurance_number || null,
        room_number: form.room_number || null,
        admission_status: form.admission_status ?? 'active'
      }

      if (editingPatient) {
        const updated = await update_patient(editingPatient.id, data)
        setPatients(prev => prev.map(p => p.id === updated.id ? updated : p))
        setToast('Patient updated successfully')
      } else {
        const created = await create_patient(data)
        setPatients(prev => [...prev, created])
        setToast('Patient created successfully')
      }
      
      setShowModal(false)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const getStatusBadge = (status: string) => {
    const className = `badge badge-${status}`
    return <span className={className}>{status}</span>
  }

  const columns: Column<PatientResponse>[] = [
    { key: 'mrn', header: 'MRN' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'room_number', header: 'Room', render: (value) => value || '-' },
    { key: 'admission_status', header: 'Status', render: (value) => getStatusBadge(String(value)) },
    { key: 'phone', header: 'Phone' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">
            ✏️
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

      {error && (
        <div className="error">
          {error}
        </div>
      )}

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search by name or MRN"
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            onChange={(e) => handleStatusFilter(e.target.value)}
          >
            <option value="all">All</option>
            {ADMISSION_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Room</label>
          <input
            type="text"
            className="form-input"
            placeholder="Room number"
            onChange={(e) => handleFilterChange('room', e.target.value)}
          />
        </div>
        <div className="form-group">
          <button className="btn btn-secondary" onClick={() => loadData(filters)}>
            🔄 Refresh
          </button>
        </div>
      </div>

      <DataTable
        data={patients}
        columns={columns}
        loading={loading}
        emptyMessage="No patients found"
      />

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingPatient ? 'Edit Patient' : 'Add Patient'}
              </h2>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid form-grid-2">
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.first_name}
                      onChange={(e) => setForm(prev => ({ ...prev, first_name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.last_name}
                      onChange={(e) => setForm(prev => ({ ...prev, last_name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth *</label>
                    <input
                      type="date"
                      className="form-input"
                      value={form.date_of_birth}
                      onChange={(e) => setForm(prev => ({ ...prev, date_of_birth: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Gender *</label>
                    <select
                      className="form-select"
                      value={form.gender}
                      onChange={(e) => setForm(prev => ({ ...prev, gender: e.target.value as any }))}
                      required
                    >
                      {GENDER_OPTIONS.map(gender => (
                        <option key={gender} value={gender}>{gender}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone *</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={form.phone}
                      onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="form-input"
                      value={form.email || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Room Number</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.room_number || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, room_number: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Admission Status</label>
                    <select
                      className="form-select"
                      value={form.admission_status}
                      onChange={(e) => setForm(prev => ({ ...prev, admission_status: e.target.value as any }))}
                    >
                      {ADMISSION_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.address || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, address: e.target.value || null }))}
                  />
                </div>
                <div className="form-grid form-grid-2">
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.emergency_contact_name || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, emergency_contact_name: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={form.emergency_contact_phone || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, emergency_contact_phone: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Insurance Provider</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.insurance_provider || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, insurance_provider: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Insurance Number</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.insurance_number || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, insurance_number: e.target.value || null }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingPatient ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}