import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_vital_signs, create_vital_sign, update_vital_sign, delete_vital_sign, get_patients } from '../api-client'
import type { VitalSignResponse, VitalSignListParams, CreateVitalSignInput, UpdateVitalSignInput, PatientResponse } from '../types'
import { VITAL_SIGN_TYPE_OPTIONS } from '../types'

export default function VitalSignsPage() {
  const [vitalSigns, setVitalSigns] = useState<VitalSignResponse[]>([])
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editingVitalSign, setEditingVitalSign] = useState<VitalSignResponse | null>(null)
  const [filters, setFilters] = useState<VitalSignListParams>({})
  const [form, setForm] = useState<CreateVitalSignInput>({
    patient_id: '',
    type: 'blood_pressure',
    value: '',
    unit: null,
    notes: null,
    recorded_by: null
  })

  const loadData = async (params: VitalSignListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_vital_signs(params)
      setVitalSigns(response.vital_signs)
      setError(null)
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

  useEffect(() => {
    loadData(filters)
  }, [filters])

  useEffect(() => {
    loadPatients()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handlePatientFilter = (patientId: string) => {
    setFilters(prev => ({
      ...prev,
      patient_id: patientId === 'all' ? undefined : patientId
    }))
  }

  const handleTypeFilter = (type: string) => {
    setFilters(prev => ({
      ...prev,
      type: type === 'all' ? undefined : type as any
    }))
  }

  const handleDateFilter = (key: 'date_from' | 'date_to', value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined
    }))
  }

  const openCreateModal = () => {
    setEditingVitalSign(null)
    setForm({
      patient_id: '',
      type: 'blood_pressure',
      value: '',
      unit: null,
      notes: null,
      recorded_by: null
    })
    setShowModal(true)
  }

  const openEditModal = (vitalSign: VitalSignResponse) => {
    setEditingVitalSign(vitalSign)
    setForm({
      patient_id: vitalSign.patient_id,
      type: vitalSign.type,
      value: vitalSign.value,
      unit: vitalSign.unit,
      notes: vitalSign.notes,
      recorded_by: vitalSign.recorded_by
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const data: UpdateVitalSignInput = {
        ...form,
        unit: form.unit || null,
        notes: form.notes || null,
        recorded_by: form.recorded_by || null
      }

      if (editingVitalSign) {
        const updated = await update_vital_sign(editingVitalSign.id, data)
        setVitalSigns(prev => prev.map(v => v.id === updated.id ? updated : v))
        setToast('Vital sign updated successfully')
      } else {
        const created = await create_vital_sign(data)
        setVitalSigns(prev => [...prev, created])
        setToast('Vital sign recorded successfully')
      }
      
      setShowModal(false)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this vital sign?')) return
    
    try {
      await delete_vital_sign(id)
      setVitalSigns(prev => prev.filter(v => v.id !== id))
      setToast('Vital sign deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const getTypeBadge = (type: string) => {
    const className = `badge badge-${type.replace('_', '-')}`
    return <span className={className}>{type.replace('_', ' ')}</span>
  }

  const getPatientName = (patientId: string) => {
    const patient = patients.find(p => p.id === patientId)
    return patient ? `${patient.last_name}, ${patient.first_name}` : patientId
  }

  const formatDateTime = (dateTime: string) => {
    return new Date(dateTime).toLocaleString()
  }

  const columns: Column<VitalSignResponse>[] = [
    { key: 'patient_id', header: 'Patient', render: (value) => getPatientName(String(value)) },
    { key: 'type', header: 'Type', render: (value) => getTypeBadge(String(value)) },
    { key: 'value', header: 'Value' },
    { key: 'unit', header: 'Unit', render: (value) => value || '-' },
    { key: 'recorded_at', header: 'Recorded At', render: (value) => formatDateTime(String(value)) },
    { key: 'recorded_by', header: 'Recorded By', render: (value) => value || '-' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">
            ✏️
          </button>
          <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">
            🗑️
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Vital Signs</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Record Vital Sign
        </button>
      </div>

      {error && (
        <div className="error">
          {error}
        </div>
      )}

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Patient</label>
          <select
            className="form-select"
            onChange={(e) => handlePatientFilter(e.target.value)}
          >
            <option value="all">All Patients</option>
            {patients.map(patient => (
              <option key={patient.id} value={patient.id}>
                {patient.last_name}, {patient.first_name} ({patient.mrn})
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Type</label>
          <select
            className="form-select"
            onChange={(e) => handleTypeFilter(e.target.value)}
          >
            <option value="all">All Types</option>
            {VITAL_SIGN_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">From Date</label>
          <input
            type="date"
            className="form-input"
            onChange={(e) => handleDateFilter('date_from', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label">To Date</label>
          <input
            type="date"
            className="form-input"
            onChange={(e) => handleDateFilter('date_to', e.target.value)}
          />
        </div>
        <div className="form-group">
          <button className="btn btn-secondary" onClick={() => loadData(filters)}>
            🔄 Refresh
          </button>
        </div>
      </div>

      <DataTable
        data={vitalSigns}
        columns={columns}
        loading={loading}
        emptyMessage="No vital signs found"
      />

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingVitalSign ? 'Edit Vital Sign' : 'Record Vital Sign'}
              </h2>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Patient *</label>
                    <select
                      className="form-select"
                      value={form.patient_id}
                      onChange={(e) => setForm(prev => ({ ...prev, patient_id: e.target.value }))}
                      required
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
                    <label className="form-label">Type *</label>
                    <select
                      className="form-select"
                      value={form.type}
                      onChange={(e) => setForm(prev => ({ ...prev, type: e.target.value as any }))}
                      required
                    >
                      {VITAL_SIGN_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Value *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.value}
                      onChange={(e) => setForm(prev => ({ ...prev, value: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Unit</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.unit || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, unit: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Recorded By</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.recorded_by || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, recorded_by: e.target.value || null }))}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={form.notes || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value || null }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingVitalSign ? 'Update' : 'Record'}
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