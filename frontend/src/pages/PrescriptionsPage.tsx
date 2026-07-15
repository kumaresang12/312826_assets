import { useState, useEffect } from 'react'
import DataTable from '../components/DataTable'
import { get_prescriptions, create_prescription, update_prescription, get_doctors, get_patients } from '../api-client'
import type { PrescriptionResponse, PrescriptionRequest, PrescriptionUpdateRequest, PrescriptionListParams, DoctorResponse, PatientResponse } from '../types'
import { PRESCRIPTION_STATUS_OPTIONS } from '../types'

export default function PrescriptionsPage() {
  const [prescriptions, setPrescriptions] = useState<PrescriptionResponse[]>([])
  const [doctors, setDoctors] = useState<DoctorResponse[]>([])
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingPrescription, setEditingPrescription] = useState<PrescriptionResponse | null>(null)
  const [filters, setFilters] = useState<PrescriptionListParams>({})

  const [createForm, setCreateForm] = useState<PrescriptionRequest>({
    patient_id: '',
    doctor_id: '',
    medication_name: '',
    dosage: '',
    frequency: '',
    duration_days: 1
  })

  const [editForm, setEditForm] = useState<PrescriptionUpdateRequest | null>(null)

  const loadPrescriptions = async (filterParams: PrescriptionListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_prescriptions(filterParams)
      setPrescriptions(response.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadDoctors = async () => {
    try {
      const doctorsList = await get_doctors()
      setDoctors(doctorsList)
    } catch (err) {
      console.error('Failed to load doctors:', err)
    }
  }

  const loadPatients = async () => {
    try {
      const patientsList = await get_patients({ page_size: 100 })
      setPatients(patientsList.items)
    } catch (err) {
      console.error('Failed to load patients:', err)
    }
  }

  useEffect(() => {
    loadPrescriptions(filters)
  }, [filters])

  useEffect(() => {
    loadDoctors()
    loadPatients()
  }, [])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newPrescription = await create_prescription(createForm)
      setPrescriptions(prev => [newPrescription, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        patient_id: '',
        doctor_id: '',
        medication_name: '',
        dosage: '',
        frequency: '',
        duration_days: 1
      })
      setToast('Prescription created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingPrescription || !editForm) return
    try {
      const updatedPrescription = await update_prescription(editingPrescription.id, editForm)
      setPrescriptions(prev => prev.map(p => p.id === updatedPrescription.id ? updatedPrescription : p))
      setEditingPrescription(null)
      setEditForm(null)
      setToast('Prescription updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const startEdit = (prescription: PrescriptionResponse) => {
    setEditingPrescription(prescription)
    setEditForm({
      dosage: prescription.dosage,
      frequency: prescription.frequency,
      duration_days: prescription.duration_days,
      instructions: prescription.instructions || '',
      notes: prescription.notes || '',
      status: prescription.status
    })
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const columns = [
    { key: 'prescription_number' as keyof PrescriptionResponse, header: 'Prescription #' },
    { 
      key: 'prescribed_date' as keyof PrescriptionResponse, 
      header: 'Date',
      render: (value: PrescriptionResponse[keyof PrescriptionResponse]) => formatDate(String(value))
    },
    { key: 'patient_name' as keyof PrescriptionResponse, header: 'Patient' },
    { key: 'medication_name' as keyof PrescriptionResponse, header: 'Medication' },
    { key: 'dosage' as keyof PrescriptionResponse, header: 'Dosage' },
    { key: 'frequency' as keyof PrescriptionResponse, header: 'Frequency' },
    { 
      key: 'status' as keyof PrescriptionResponse, 
      header: 'Status',
      render: (value: PrescriptionResponse[keyof PrescriptionResponse]) => (
        <span className={`status-pill status-${value}`}>
          {String(value).charAt(0).toUpperCase() + String(value).slice(1)}
        </span>
      )
    },
    {
      key: 'id' as keyof PrescriptionResponse,
      header: 'Actions',
      render: (_: PrescriptionResponse[keyof PrescriptionResponse], row: PrescriptionResponse) => (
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
        <h1 className="page-title">Prescriptions</h1>
        <p className="page-subtitle">Manage patient prescriptions and medications</p>
      </div>

      {error && (
        <div className="error">
          {error}
        </div>
      )}

      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Patient</label>
            <select
              className="select"
              value={filters.patient_id || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, patient_id: e.target.value }))}
            >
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
            <select
              className="select"
              value={filters.status || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
            >
              <option value="">All</option>
              {PRESCRIPTION_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
              + New Prescription
            </button>
          </div>
        </div>

        <DataTable
          data={prescriptions}
          columns={columns}
          loading={loading}
          emptyMessage="No prescriptions found"
        />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Prescription</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleCreateSubmit}>
                <div className="form-group">
                  <label className="form-label">Patient *</label>
                  <select
                    className="form-control"
                    value={createForm.patient_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, patient_id: e.target.value }))}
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
                  <label className="form-label">Doctor *</label>
                  <select
                    className="form-control"
                    value={createForm.doctor_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, doctor_id: e.target.value }))}
                    required
                  >
                    <option value="">Select Doctor</option>
                    {doctors.map(doctor => (
                      <option key={doctor.id} value={doctor.id}>
                        Dr. {doctor.first_name} {doctor.last_name} - {doctor.specialization}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Medication Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={createForm.medication_name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, medication_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Dosage *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g., 500mg"
                    value={createForm.dosage}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, dosage: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Frequency *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g., Twice daily"
                    value={createForm.frequency}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, frequency: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Duration (days) *</label>
                  <input
                    type="number"
                    className="form-control"
                    min="1"
                    value={createForm.duration_days}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, duration_days: Number(e.target.value) }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Instructions</label>
                  <textarea
                    className="form-control textarea"
                    value={createForm.instructions || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, instructions: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-control textarea"
                    value={createForm.notes || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, notes: e.target.value }))}
                  />
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Create Prescription
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {editingPrescription && editForm && (
        <div className="modal-overlay" onClick={() => setEditingPrescription(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Prescription</h2>
              <button className="modal-close" onClick={() => setEditingPrescription(null)}>×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleEditSubmit}>
                <div className="form-group">
                  <label className="form-label">Dosage</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editForm.dosage || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, dosage: e.target.value }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Frequency</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editForm.frequency || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, frequency: e.target.value }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Duration (days)</label>
                  <input
                    type="number"
                    className="form-control"
                    min="1"
                    value={editForm.duration_days || 1}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, duration_days: Number(e.target.value) }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-control"
                    value={editForm.status || 'active'}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, status: e.target.value as 'active' | 'completed' | 'cancelled' }) : null)}
                  >
                    {PRESCRIPTION_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Instructions</label>
                  <textarea
                    className="form-control textarea"
                    value={editForm.instructions || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, instructions: e.target.value }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-control textarea"
                    value={editForm.notes || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, notes: e.target.value }) : null)}
                  />
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setEditingPrescription(null)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Update Prescription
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