import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import type { 
  AdministrationResponse, 
  AdministrationRequest, 
  AdministrationListParams, 
  AdministrationStatus,
  PatientResponse,
  MedicationResponse
} from '../types'
import { ADMINISTRATION_STATUS_OPTIONS } from '../types'
import { 
  get_administrations, 
  create_administration, 
  update_administration,
  get_patients,
  get_medications
} from '../api-client'

export default function AdministrationsPage() {
  const navigate = useNavigate()
  const [administrations, setAdministrations] = useState<AdministrationResponse[]>([])
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [medications, setMedications] = useState<MedicationResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<AdministrationListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingAdministration, setEditingAdministration] = useState<AdministrationResponse | null>(null)
  const [formData, setFormData] = useState<AdministrationRequest>({
    patient_id: '',
    medication_id: '',
    dosage: 0,
    scheduled_time: '',
    route: null,
    notes: null,
    status: 'scheduled'
  })
  const [toast, setToast] = useState<string | null>(null)

  const loadData = async (params: AdministrationListParams = {}) => {
    setLoading(true)
    setError(null)
    try {
      const response = await get_administrations(params)
      setAdministrations(response.administrations)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadPatients = async () => {
    try {
      const response = await get_patients({ page_size: 100 })
      setPatients(response.patients)
    } catch (err) {
      console.error('Failed to load patients:', err)
    }
  }

  const loadMedications = async () => {
    try {
      const response = await get_medications({ page_size: 100 })
      setMedications(response.medications)
    } catch (err) {
      console.error('Failed to load medications:', err)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  useEffect(() => {
    loadPatients()
    loadMedications()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof AdministrationListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' || value === 'all' ? undefined : value
    }))
  }

  const openCreateModal = () => {
    setEditingAdministration(null)
    setFormData({
      patient_id: '',
      medication_id: '',
      dosage: 0,
      scheduled_time: '',
      route: null,
      notes: null,
      status: 'scheduled'
    })
    setShowModal(true)
  }

  const openEditModal = (administration: AdministrationResponse) => {
    setEditingAdministration(administration)
    setFormData({
      patient_id: administration.patient_id,
      medication_id: administration.medication_id,
      dosage: administration.dosage,
      scheduled_time: administration.scheduled_time,
      route: administration.route,
      notes: administration.notes,
      status: administration.status
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (editingAdministration) {
        const updated = await update_administration(editingAdministration.id, formData)
        setAdministrations(prev => prev.map(a => a.id === updated.id ? updated : a))
        setToast('Administration updated successfully')
      } else {
        const created = await create_administration(formData)
        setAdministrations(prev => [created, ...prev])
        setToast('Administration scheduled successfully')
      }
      setShowModal(false)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const updateStatus = async (administration: AdministrationResponse, status: AdministrationStatus) => {
    try {
      const updated = await update_administration(administration.id, { 
        ...administration, 
        status
      })
      setAdministrations(prev => prev.map(a => a.id === updated.id ? updated : a))
      setToast('Status updated')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const columns: Column<AdministrationResponse>[] = [
    { key: 'patient_name', header: 'Patient Name' },
    { key: 'medication_name', header: 'Medication Name' },
    { key: 'dosage', header: 'Dosage' },
    { 
      key: 'scheduled_time', 
      header: 'Scheduled Time',
      render: (value) => new Date(String(value)).toLocaleString()
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value, row) => (
        <select 
          className={`status-pill status-${value}`}
          value={String(value)}
          onChange={(e) => updateStatus(row, e.target.value as AdministrationStatus)}
        >
          {ADMINISTRATION_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    { key: 'administered_by', header: 'Administered By' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">
            ✏️
          </button>
          <button className="btn btn-secondary" onClick={() => navigate(`/administrations/${row.id}`)}>
            Details
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Administrations</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Schedule Administration
        </button>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Patient</label>
              <select className="select" onChange={(e) => handleFilterChange('patient_id', e.target.value)}>
                <option value="">All Patients</option>
                {patients.map(patient => (
                  <option key={patient.id} value={patient.id}>
                    {patient.first_name} {patient.last_name}
                  </option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select className="select" onChange={(e) => handleFilterChange('status', e.target.value)}>
                <option value="all">All Statuses</option>
                {ADMINISTRATION_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Date From</label>
              <input
                type="date"
                className="input"
                onChange={(e) => handleFilterChange('date_from', e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Date To</label>
              <input
                type="date"
                className="input"
                onChange={(e) => handleFilterChange('date_to', e.target.value)}
              />
            </div>
          </div>

          <DataTable
            data={administrations}
            columns={columns}
            loading={loading}
            error={error}
            emptyMessage="No administrations found"
          />
        </div>
      </div>

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingAdministration ? 'Edit Administration' : 'Schedule Administration'}
              </h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Patient <span className="required">*</span></label>
                    <select
                      className="form-select"
                      value={formData.patient_id}
                      onChange={(e) => setFormData(prev => ({ ...prev, patient_id: e.target.value }))}
                      required
                    >
                      <option value="">Select Patient</option>
                      {patients.map(patient => (
                        <option key={patient.id} value={patient.id}>
                          {patient.first_name} {patient.last_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Medication <span className="required">*</span></label>
                    <select
                      className="form-select"
                      value={formData.medication_id}
                      onChange={(e) => setFormData(prev => ({ ...prev, medication_id: e.target.value }))}
                      required
                    >
                      <option value="">Select Medication</option>
                      {medications.map(medication => (
                        <option key={medication.id} value={medication.id}>
                          {medication.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Dosage <span className="required">*</span></label>
                    <input
                      type="number"
                      step="0.01"
                      className="form-input"
                      value={formData.dosage}
                      onChange={(e) => setFormData(prev => ({ ...prev, dosage: Number(e.target.value) }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Scheduled Time <span className="required">*</span></label>
                    <input
                      type="datetime-local"
                      className="form-input"
                      value={formData.scheduled_time}
                      onChange={(e) => setFormData(prev => ({ ...prev, scheduled_time: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Route</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.route || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, route: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={formData.status}
                      onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as AdministrationStatus }))}
                    >
                      {ADMINISTRATION_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Notes</label>
                    <textarea
                      className="form-textarea"
                      value={formData.notes || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value || null }))}
                    />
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