import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { EncounterResponse, EncounterListParams, CreateEncounterRequest, UpdateEncounterRequest, PatientResponse, ENCOUNTER_TYPE_OPTIONS, ENCOUNTER_STATUS_OPTIONS } from '../types'
import { get_encounters, create_encounter, update_encounter, get_patients } from '../api-client'

function EncountersPage() {
  const [encounters, setEncounters] = useState<EncounterResponse[]>([])
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<EncounterListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingEncounter, setEditingEncounter] = useState<EncounterResponse | null>(null)
  const [createForm, setCreateForm] = useState<CreateEncounterRequest>({
    patient_id: '',
    type: 'outpatient',
    scheduled_date: '',
    status: 'scheduled'
  })
  const [editForm, setEditForm] = useState<UpdateEncounterRequest | null>(null)

  useEffect(() => {
    loadEncounters()
    loadPatients()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadEncounters = async () => {
    try {
      setLoading(true)
      const response = await get_encounters(filters)
      setEncounters(response.encounters)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadPatients = async () => {
    try {
      const response = await get_patients()
      setPatients(response.patients)
    } catch (err) {
      console.error('Failed to load patients:', err)
    }
  }

  const handlePatientFilter = (patientId: string) => {
    setFilters(prev => ({ ...prev, patient_id: patientId === 'all' ? undefined : patientId }))
  }

  const handleTypeFilter = (type: string) => {
    setFilters(prev => ({ ...prev, type: type === 'all' ? undefined : type }))
  }

  const handleStatusFilter = (selectedStatuses: string[]) => {
    setFilters(prev => ({ ...prev, status: selectedStatuses.length === 0 ? undefined : selectedStatuses }))
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newEncounter = await create_encounter(createForm)
      setEncounters(prev => [...prev, newEncounter])
      setShowCreateModal(false)
      setCreateForm({
        patient_id: '',
        type: 'outpatient',
        scheduled_date: '',
        status: 'scheduled'
      })
      setToast('Encounter created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingEncounter || !editForm) return
    try {
      const updatedEncounter = await update_encounter(editingEncounter.id, editForm)
      setEncounters(prev => prev.map(enc => enc.id === editingEncounter.id ? updatedEncounter : enc))
      setEditingEncounter(null)
      setEditForm(null)
      setToast('Encounter updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleStatusUpdate = async (encounter: EncounterResponse, newStatus: string) => {
    try {
      const updatedEncounter = await update_encounter(encounter.id, { ...encounter, status: newStatus as any })
      setEncounters(prev => prev.map(enc => enc.id === encounter.id ? updatedEncounter : enc))
      setToast('Encounter status updated')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (encounter: EncounterResponse) => {
    setEditingEncounter(encounter)
    setEditForm(encounter)
  }

  const getPatientName = (patientId: string) => {
    const patient = patients.find(p => p.id === patientId)
    return patient ? `${patient.first_name} ${patient.last_name}` : 'Unknown'
  }

  const columns: Column<EncounterResponse>[] = [
    { key: 'encounter_number', header: 'Encounter Number' },
    {
      key: 'patient_id',
      header: 'Patient Name',
      render: (value) => getPatientName(String(value))
    },
    {
      key: 'type',
      header: 'Type',
      render: (value) => String(value).charAt(0).toUpperCase() + String(value).slice(1)
    },
    {
      key: 'scheduled_date',
      header: 'Scheduled Date',
      render: (value) => new Date(String(value)).toLocaleString()
    },
    { key: 'provider_name', header: 'Provider' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          className={`status-pill status-${value}`}
          value={String(value)}
          onChange={(e) => handleStatusUpdate(row, e.target.value)}
        >
          {ENCOUNTER_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    { key: 'department', header: 'Department' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Encounters</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Encounter
        </button>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Patient</label>
          <select className="select" onChange={(e) => handlePatientFilter(e.target.value)}>
            <option value="all">All Patients</option>
            {patients.map(patient => (
              <option key={patient.id} value={patient.id}>
                {patient.last_name}, {patient.first_name} ({patient.mrn})
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="select" onChange={(e) => handleTypeFilter(e.target.value)}>
            <option value="all">All Types</option>
            {ENCOUNTER_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <div className="checkbox-group">
            {ENCOUNTER_STATUS_OPTIONS.map(status => (
              <div key={status} className="checkbox-item">
                <input
                  type="checkbox"
                  className="checkbox"
                  id={`status-${status}`}
                  onChange={(e) => {
                    const currentStatuses = filters.status || []
                    const newStatuses = e.target.checked
                      ? [...currentStatuses, status]
                      : currentStatuses.filter(s => s !== status)
                    handleStatusFilter(newStatuses)
                  }}
                />
                <label htmlFor={`status-${status}`} className="checkbox-label">{status}</label>
              </div>
            ))}
          </div>
        </div>
      </div>

      <DataTable
        data={encounters}
        columns={columns}
        loading={loading}
        emptyMessage="No encounters scheduled"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Encounter</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label required">Patient</label>
                    <select
                      className="select"
                      required
                      value={createForm.patient_id}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, patient_id: e.target.value }))}
                    >
                      <option value="">Select Patient</option>
                      {patients.map(patient => (
                        <option key={patient.id} value={patient.id}>
                          {patient.last_name}, {patient.first_name} ({patient.mrn})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Type</label>
                    <select
                      className="select"
                      required
                      value={createForm.type}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, type: e.target.value as any }))}
                    >
                      {ENCOUNTER_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Scheduled Date</label>
                    <input
                      type="datetime-local"
                      className="input"
                      required
                      value={createForm.scheduled_date}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, scheduled_date: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="select"
                      value={createForm.status}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, status: e.target.value as any }))}
                    >
                      {ENCOUNTER_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Provider Name</label>
                    <input
                      type="text"
                      className="input"
                      value={createForm.provider_name || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, provider_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Department</label>
                    <input
                      type="text"
                      className="input"
                      value={createForm.department || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, department: e.target.value }))}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Chief Complaint</label>
                    <input
                      type="text"
                      className="input"
                      value={createForm.chief_complaint || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, chief_complaint: e.target.value }))}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Notes</label>
                    <textarea
                      className="textarea"
                      value={createForm.notes || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, notes: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Encounter
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingEncounter && editForm && (
        <div className="modal-overlay" onClick={() => setEditingEncounter(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Encounter</h2>
              <button className="modal-close" onClick={() => setEditingEncounter(null)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label required">Patient</label>
                    <select
                      className="select"
                      required
                      value={editForm.patient_id}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, patient_id: e.target.value } : null)}
                    >
                      <option value="">Select Patient</option>
                      {patients.map(patient => (
                        <option key={patient.id} value={patient.id}>
                          {patient.last_name}, {patient.first_name} ({patient.mrn})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Type</label>
                    <select
                      className="select"
                      required
                      value={editForm.type}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, type: e.target.value as any } : null)}
                    >
                      {ENCOUNTER_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Scheduled Date</label>
                    <input
                      type="datetime-local"
                      className="input"
                      required
                      value={editForm.scheduled_date}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, scheduled_date: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="select"
                      value={editForm.status}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, status: e.target.value as any } : null)}
                    >
                      {ENCOUNTER_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Provider Name</label>
                    <input
                      type="text"
                      className="input"
                      value={editForm.provider_name || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, provider_name: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Department</label>
                    <input
                      type="text"
                      className="input"
                      value={editForm.department || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, department: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Chief Complaint</label>
                    <input
                      type="text"
                      className="input"
                      value={editForm.chief_complaint || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, chief_complaint: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Notes</label>
                    <textarea
                      className="textarea"
                      value={editForm.notes || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, notes: e.target.value } : null)}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingEncounter(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Encounter
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}

export default EncountersPage