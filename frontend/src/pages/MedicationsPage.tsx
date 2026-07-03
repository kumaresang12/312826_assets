import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_medications, create_medication, update_medication, get_patients } from '../api-client'
import type { MedicationResponse, MedicationRequest, MedicationListParams, PatientResponse } from '../types'
import { MEDICATION_STATUS_OPTIONS, MEDICATION_ROUTE_OPTIONS } from '../types'

export default function MedicationsPage() {
  const [medications, setMedications] = useState<MedicationResponse[]>([])
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<MedicationListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedMedication, setSelectedMedication] = useState<MedicationResponse | null>(null)
  const [createForm, setCreateForm] = useState<MedicationRequest>({
    patient_id: '',
    medication_name: '',
    dosage: '',
    frequency: '',
    route: 'oral',
    prescribed_by: '',
    status: 'active'
  })
  const [editForm, setEditForm] = useState<MedicationRequest | null>(null)

  const loadData = async (params: MedicationListParams = {}) => {
    try {
      setLoading(true)
      setError(null)
      const [medsData, patientsData] = await Promise.all([
        get_medications(params),
        get_patients()
      ])
      setMedications(medsData.items)
      setPatients(patientsData.items)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newMedication = await create_medication(createForm)
      setMedications([...medications, newMedication])
      setShowCreateModal(false)
      setCreateForm({
        patient_id: '',
        medication_name: '',
        dosage: '',
        frequency: '',
        route: 'oral',
        prescribed_by: '',
        status: 'active'
      })
      setToast('Medication created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedMedication || !editForm) return
    try {
      const updatedMedication = await update_medication(selectedMedication.id, editForm)
      setMedications(medications.map(m => m.id === selectedMedication.id ? updatedMedication : m))
      setShowEditModal(false)
      setSelectedMedication(null)
      setEditForm(null)
      setToast('Medication updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openEditModal = (medication: MedicationResponse) => {
    setSelectedMedication(medication)
    setEditForm({
      patient_id: medication.patient_id,
      medication_name: medication.medication_name,
      dosage: medication.dosage,
      frequency: medication.frequency,
      route: medication.route,
      prescribed_by: medication.prescribed_by,
      start_date: medication.start_date,
      end_date: medication.end_date,
      instructions: medication.instructions,
      status: medication.status
    })
    setShowEditModal(true)
  }

  const columns: Column<MedicationResponse>[] = [
    { key: 'order_number', header: 'Order Number' },
    { key: 'patient_name', header: 'Patient Name' },
    { key: 'medication_name', header: 'Medication' },
    { key: 'dosage', header: 'Dosage' },
    { 
      key: 'route',
      header: 'Route',
      render: (value) => String(value).toUpperCase()
    },
    { 
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`pill pill-${value}`}>{String(value)}</span>
    },
    { key: 'prescriber_name', header: 'Prescribed By' },
    { 
      key: 'start_date',
      header: 'Start Date',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : ''
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
          Edit
        </button>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Medications</h1>
        <p className="page-description">Manage medication orders and prescriptions</p>
      </div>

      <div className="filters">
        <div className="filter-row">
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input
              type="text"
              className="filter-input"
              placeholder="Search medications..."
              value={filters.search || ''}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            />
          </div>
          <div className="filter-group">
            <label className="filter-label">Patient</label>
            <select
              className="filter-select"
              value={filters.patient_id || ''}
              onChange={(e) => setFilters({ ...filters, patient_id: e.target.value })}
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
              className="filter-select"
              value={filters.status || ''}
              onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
            >
              <option value="">All</option>
              {MEDICATION_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
              + Add Medication
            </button>
          </div>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      {loading ? (
        <div className="loading">Loading...</div>
      ) : (
        <DataTable data={medications} columns={columns} />
      )}

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Add New Medication</h2>
              <button className="close-btn" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label">Patient *</label>
                <select
                  className="form-select"
                  required
                  value={createForm.patient_id}
                  onChange={(e) => setCreateForm({ ...createForm, patient_id: e.target.value })}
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
                <label className="form-label">Medication Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={createForm.medication_name}
                  onChange={(e) => setCreateForm({ ...createForm, medication_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Dosage *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={createForm.dosage}
                  onChange={(e) => setCreateForm({ ...createForm, dosage: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Frequency *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={createForm.frequency}
                  onChange={(e) => setCreateForm({ ...createForm, frequency: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Route *</label>
                <select
                  className="form-select"
                  required
                  value={createForm.route}
                  onChange={(e) => setCreateForm({ ...createForm, route: e.target.value as any })}
                >
                  {MEDICATION_ROUTE_OPTIONS.map(route => (
                    <option key={route} value={route}>{route}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Prescribed By *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={createForm.prescribed_by}
                  onChange={(e) => setCreateForm({ ...createForm, prescribed_by: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Instructions</label>
                <textarea
                  className="form-textarea"
                  value={createForm.instructions || ''}
                  onChange={(e) => setCreateForm({ ...createForm, instructions: e.target.value })}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Create Medication</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Medication</h2>
              <button className="close-btn" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">Medication Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={editForm.medication_name}
                  onChange={(e) => setEditForm({ ...editForm, medication_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status || ''}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                >
                  {MEDICATION_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Update Medication</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  )
}