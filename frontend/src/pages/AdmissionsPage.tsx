import { useState, useEffect } from 'react'
import DataTable from '../components/DataTable'
import { get_admissions, create_admission, update_admission, get_beds, get_doctors, get_patients } from '../api-client'
import type { AdmissionResponse, AdmissionRequest, AdmissionUpdateRequest, AdmissionListParams, BedResponse, DoctorResponse, PatientResponse } from '../types'
import { ADMISSION_STATUS_OPTIONS } from '../types'

export default function AdmissionsPage() {
  const [admissions, setAdmissions] = useState<AdmissionResponse[]>([])
  const [beds, setBeds] = useState<BedResponse[]>([])
  const [doctors, setDoctors] = useState<DoctorResponse[]>([])
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingAdmission, setEditingAdmission] = useState<AdmissionResponse | null>(null)
  const [filters, setFilters] = useState<AdmissionListParams>({})

  const [createForm, setCreateForm] = useState<AdmissionRequest>({
    patient_id: '',
    bed_id: '',
    admission_reason: '',
    admitting_doctor_id: ''
  })

  const [editForm, setEditForm] = useState<AdmissionUpdateRequest | null>(null)

  const loadAdmissions = async (filterParams: AdmissionListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_admissions(filterParams)
      setAdmissions(response.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadBeds = async () => {
    try {
      const bedsList = await get_beds({ status: 'available' })
      setBeds(bedsList)
    } catch (err) {
      console.error('Failed to load beds:', err)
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
    loadAdmissions(filters)
  }, [filters])

  useEffect(() => {
    loadBeds()
    loadDoctors()
    loadPatients()
  }, [])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newAdmission = await create_admission(createForm)
      setAdmissions(prev => [newAdmission, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        patient_id: '',
        bed_id: '',
        admission_reason: '',
        admitting_doctor_id: ''
      })
      setToast('Patient admitted successfully')
      loadBeds()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingAdmission || !editForm) return
    try {
      const updatedAdmission = await update_admission(editingAdmission.id, editForm)
      setAdmissions(prev => prev.map(a => a.id === updatedAdmission.id ? updatedAdmission : a))
      setEditingAdmission(null)
      setEditForm(null)
      setToast('Admission updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const startEdit = (admission: AdmissionResponse) => {
    setEditingAdmission(admission)
    setEditForm({
      bed_id: admission.bed_id,
      admission_reason: admission.admission_reason,
      expected_discharge_date: admission.expected_discharge_date,
      actual_discharge_date: admission.actual_discharge_date,
      discharge_notes: admission.discharge_notes || '',
      status: admission.status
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
    { 
      key: 'admission_date' as keyof AdmissionResponse, 
      header: 'Admission Date',
      render: (value: AdmissionResponse[keyof AdmissionResponse]) => formatDate(String(value))
    },
    { key: 'patient_name' as keyof AdmissionResponse, header: 'Patient' },
    { key: 'bed_number' as keyof AdmissionResponse, header: 'Bed' },
    { key: 'ward' as keyof AdmissionResponse, header: 'Ward' },
    { key: 'admitting_doctor_name' as keyof AdmissionResponse, header: 'Doctor' },
    { 
      key: 'status' as keyof AdmissionResponse, 
      header: 'Status',
      render: (value: AdmissionResponse[keyof AdmissionResponse]) => (
        <span className={`status-pill status-${value}`}>
          {String(value).charAt(0).toUpperCase() + String(value).slice(1)}
        </span>
      )
    },
    {
      key: 'id' as keyof AdmissionResponse,
      header: 'Actions',
      render: (_: AdmissionResponse[keyof AdmissionResponse], row: AdmissionResponse) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => startEdit(row)}>
            Edit
          </button>
        </div>
      )
    }
  ]

  const uniqueWards = [...new Set(admissions.map(a => a.ward))].sort()

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Admissions</h1>
        <p className="page-subtitle">Track patient admissions and discharges</p>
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
              {ADMISSION_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Ward</label>
            <select
              className="select"
              value={filters.ward || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, ward: e.target.value }))}
            >
              <option value="">All Wards</option>
              {uniqueWards.map(ward => (
                <option key={ward} value={ward}>
                  {ward}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
              + Admit Patient
            </button>
          </div>
        </div>

        <DataTable
          data={admissions}
          columns={columns}
          loading={loading}
          emptyMessage="No active admissions"
        />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Admit Patient</h2>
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
                  <label className="form-label">Available Bed *</label>
                  <select
                    className="form-control"
                    value={createForm.bed_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, bed_id: e.target.value }))}
                    required
                  >
                    <option value="">Select Bed</option>
                    {beds.map(bed => (
                      <option key={bed.id} value={bed.id}>
                        {bed.bed_number} - {bed.ward} (Room {bed.room_number})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Admitting Doctor *</label>
                  <select
                    className="form-control"
                    value={createForm.admitting_doctor_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, admitting_doctor_id: e.target.value }))}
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
                  <label className="form-label">Admission Reason *</label>
                  <textarea
                    className="form-control textarea"
                    value={createForm.admission_reason}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, admission_reason: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Expected Discharge Date</label>
                  <input
                    type="date"
                    className="form-control"
                    value={createForm.expected_discharge_date || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, expected_discharge_date: e.target.value }))}
                  />
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Admit Patient
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {editingAdmission && editForm && (
        <div className="modal-overlay" onClick={() => setEditingAdmission(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Admission</h2>
              <button className="modal-close" onClick={() => setEditingAdmission(null)}>×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleEditSubmit}>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-control"
                    value={editForm.status || 'admitted'}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, status: e.target.value as 'admitted' | 'discharged' | 'transferred' }) : null)}
                  >
                    {ADMISSION_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Expected Discharge Date</label>
                  <input
                    type="date"
                    className="form-control"
                    value={editForm.expected_discharge_date || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, expected_discharge_date: e.target.value }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Actual Discharge Date</label>
                  <input
                    type="date"
                    className="form-control"
                    value={editForm.actual_discharge_date || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, actual_discharge_date: e.target.value }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Discharge Notes</label>
                  <textarea
                    className="form-control textarea"
                    value={editForm.discharge_notes || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, discharge_notes: e.target.value }) : null)}
                  />
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setEditingAdmission(null)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Update Admission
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