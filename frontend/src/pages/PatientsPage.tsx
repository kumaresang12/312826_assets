import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_patients, create_patient, update_patient, get_doctors } from '../api-client'
import type { PatientResponse, PatientRequest, PatientListParams, DoctorResponse } from '../types'
import { SPECIES_OPTIONS, PATIENT_STATUS_OPTIONS, GENDER_OPTIONS } from '../types'

export default function PatientsPage() {
  const navigate = useNavigate()
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [doctors, setDoctors] = useState<DoctorResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<PatientListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingPatient, setEditingPatient] = useState<PatientResponse | null>(null)
  const [form, setForm] = useState<PatientRequest>({
    name: '',
    species: 'cat',
    breed: '',
    date_of_birth: '',
    owner_name: '',
    owner_phone: '',
    status: 'active'
  })

  const loadData = async (params: PatientListParams = {}) => {
    try {
      setError(null)
      const [patientsData, doctorsData] = await Promise.all([
        get_patients(params),
        get_doctors()
      ])
      setPatients(patientsData.patients)
      setDoctors(doctorsData.doctors)
    } catch (e) {
      setError((e as Error).message)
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
    setFilters(prev => ({ ...prev, [key]: value || undefined }))
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newPatient = await create_patient(form)
      setPatients(prev => [newPatient, ...prev])
      setShowCreateModal(false)
      setForm({
        name: '',
        species: 'cat',
        breed: '',
        date_of_birth: '',
        owner_name: '',
        owner_phone: '',
        status: 'active'
      })
      setToast('Patient created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingPatient) return
    try {
      const updated = await update_patient(editingPatient.id, form)
      setPatients(prev => prev.map(p => p.id === updated.id ? updated : p))
      setEditingPatient(null)
      setToast('Patient updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleStatusChange = async (patient: PatientResponse, newStatus: 'active' | 'inactive') => {
    try {
      const updated = await update_patient(patient.id, { ...patient, status: newStatus })
      setPatients(prev => prev.map(p => p.id === updated.id ? updated : p))
      setToast('Status updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openEditModal = (patient: PatientResponse) => {
    setEditingPatient(patient)
    setForm({ ...patient })
  }

  const columns: Column<PatientResponse>[] = [
    { key: 'name', header: 'Name' },
    { 
      key: 'species', 
      header: 'Species',
      render: (value) => (
        <span className={`status-pill species-${value}`}>{String(value)}</span>
      )
    },
    { key: 'breed', header: 'Breed' },
    { key: 'owner_name', header: 'Owner' },
    { key: 'owner_phone', header: 'Phone' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value, row) => (
        <div className="dropdown">
          <span className={`status-pill status-${value}`}>{String(value)}</span>
          <div className="dropdown-menu">
            <button 
              className="dropdown-item"
              onClick={(e) => {
                e.stopPropagation()
                handleStatusChange(row, 'active')
              }}
            >
              Active
            </button>
            <button 
              className="dropdown-item"
              onClick={(e) => {
                e.stopPropagation()
                handleStatusChange(row, 'inactive')
              }}
            >
              Inactive
            </button>
          </div>
        </div>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button 
          className="btn btn-sm btn-secondary"
          onClick={(e) => {
            e.stopPropagation()
            openEditModal(row)
          }}
        >
          Edit
        </button>
      )
    }
  ]

  if (loading) return <div className="loading">Loading patients...</div>

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <p className="page-subtitle">Manage patient records and information</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Patient List</h2>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Add Patient
          </button>
        </div>
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input 
                type="text"
                className="input"
                placeholder="Search by name or owner"
                value={filters.search || ''}
                onChange={(e) => handleFilterChange('search', e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Species</label>
              <select 
                className="select"
                value={filters.species || ''}
                onChange={(e) => handleFilterChange('species', e.target.value)}
              >
                <option value="">All</option>
                {SPECIES_OPTIONS.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select 
                className="select"
                value={filters.status || ''}
                onChange={(e) => handleFilterChange('status', e.target.value)}
              >
                <option value="">All</option>
                {PATIENT_STATUS_OPTIONS.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          {patients.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">🐾</div>
              <h3 className="empty-state-title">No patients found</h3>
              <p className="empty-state-text">Get started by adding your first patient</p>
              <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
                Add Patient
              </button>
            </div>
          ) : (
            <DataTable 
              data={patients} 
              columns={columns}
              onRowClick={(row) => navigate(`/patients/${row.id}`)}
            />
          )}
        </div>
      </div>

      {(showCreateModal || editingPatient) && (
        <div className="modal-overlay" onClick={() => {
          setShowCreateModal(false)
          setEditingPatient(null)
        }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingPatient ? 'Edit Patient' : 'Add New Patient'}
              </h3>
              <button 
                className="modal-close"
                onClick={() => {
                  setShowCreateModal(false)
                  setEditingPatient(null)
                }}
              >
                ×
              </button>
            </div>
            <div className="modal-content">
              <form onSubmit={editingPatient ? handleEditSubmit : handleCreateSubmit}>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label form-label-required">Name</label>
                    <input 
                      type="text"
                      className="input"
                      value={form.name}
                      onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label form-label-required">Species</label>
                    <select 
                      className="select"
                      value={form.species}
                      onChange={(e) => setForm(prev => ({ ...prev, species: e.target.value as any }))}
                      required
                    >
                      {SPECIES_OPTIONS.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label form-label-required">Breed</label>
                    <input 
                      type="text"
                      className="input"
                      value={form.breed}
                      onChange={(e) => setForm(prev => ({ ...prev, breed: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label form-label-required">Date of Birth</label>
                    <input 
                      type="date"
                      className="input"
                      value={form.date_of_birth}
                      onChange={(e) => setForm(prev => ({ ...prev, date_of_birth: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Gender</label>
                    <select 
                      className="select"
                      value={form.gender || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, gender: e.target.value as any || undefined }))}
                    >
                      <option value="">Select gender</option>
                      {GENDER_OPTIONS.map(g => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Color</label>
                    <input 
                      type="text"
                      className="input"
                      value={form.color || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, color: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Weight (kg)</label>
                    <input 
                      type="number"
                      step="0.1"
                      className="input"
                      value={form.weight || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, weight: e.target.value ? Number(e.target.value) : undefined }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Microchip ID</label>
                    <input 
                      type="text"
                      className="input"
                      value={form.microchip_id || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, microchip_id: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label form-label-required">Owner Name</label>
                    <input 
                      type="text"
                      className="input"
                      value={form.owner_name}
                      onChange={(e) => setForm(prev => ({ ...prev, owner_name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label form-label-required">Owner Phone</label>
                    <input 
                      type="tel"
                      className="input"
                      value={form.owner_phone}
                      onChange={(e) => setForm(prev => ({ ...prev, owner_phone: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Owner Email</label>
                    <input 
                      type="email"
                      className="input"
                      value={form.owner_email || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, owner_email: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact</label>
                    <input 
                      type="text"
                      className="input"
                      value={form.emergency_contact || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, emergency_contact: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Phone</label>
                    <input 
                      type="tel"
                      className="input"
                      value={form.emergency_phone || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, emergency_phone: e.target.value }))}
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Owner Address</label>
                    <input 
                      type="text"
                      className="input"
                      value={form.owner_address || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, owner_address: e.target.value }))}
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Notes</label>
                    <textarea 
                      className="textarea"
                      rows={3}
                      value={form.notes || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="form-actions">
                  <button 
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setShowCreateModal(false)
                      setEditingPatient(null)
                    }}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {editingPatient ? 'Update' : 'Create'} Patient
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">{toast}</div>
      )}
    </div>
  )
}