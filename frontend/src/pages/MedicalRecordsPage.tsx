import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_medical_records, create_medical_record, update_medical_record, get_doctors, get_patients } from '../api-client'
import type { MedicalRecordResponse, MedicalRecordRequest, MedicalRecordListParams, DoctorResponse, PatientResponse } from '../types'
import { RECORD_TYPE_OPTIONS } from '../types'

export default function MedicalRecordsPage() {
  const navigate = useNavigate()
  const [records, setRecords] = useState<MedicalRecordResponse[]>([])
  const [doctors, setDoctors] = useState<DoctorResponse[]>([])
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<MedicalRecordListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingRecord, setEditingRecord] = useState<MedicalRecordResponse | null>(null)
  const [form, setForm] = useState<MedicalRecordRequest>({
    patient_id: '',
    doctor_id: '',
    record_type: 'examination',
    record_date: '',
    follow_up_required: false
  })

  const loadData = async (params: MedicalRecordListParams = {}) => {
    try {
      setError(null)
      const [recordsData, doctorsData, patientsData] = await Promise.all([
        get_medical_records(params),
        get_doctors(),
        get_patients({ page_size: 1000 })
      ])
      setRecords(recordsData.records)
      setDoctors(doctorsData.doctors)
      setPatients(patientsData.patients)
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

  const handleFilterChange = (key: keyof MedicalRecordListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }))
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newRecord = await create_medical_record(form)
      setRecords(prev => [newRecord, ...prev])
      setShowCreateModal(false)
      setForm({
        patient_id: '',
        doctor_id: '',
        record_type: 'examination',
        record_date: '',
        follow_up_required: false
      })
      setToast('Medical record created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingRecord) return
    try {
      const updated = await update_medical_record(editingRecord.id, form)
      setRecords(prev => prev.map(r => r.id === updated.id ? updated : r))
      setEditingRecord(null)
      setToast('Medical record updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openEditModal = (record: MedicalRecordResponse) => {
    setEditingRecord(record)
    setForm({ ...record })
  }

  const columns: Column<MedicalRecordResponse>[] = [
    { key: 'record_date', header: 'Date' },
    { key: 'patient_name', header: 'Patient' },
    { key: 'doctor_name', header: 'Doctor' },
    { 
      key: 'record_type', 
      header: 'Type',
      render: (value) => (
        <span className={`status-pill record-${value}`}>{String(value).replace('_', ' ')}</span>
      )
    },
    { key: 'diagnosis', header: 'Diagnosis' },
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

  if (loading) return <div className="loading">Loading medical records...</div>

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Medical Records</h1>
        <p className="page-subtitle">View and create medical records</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Medical Records</h2>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Add Record
          </button>
        </div>
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Patient</label>
              <select 
                className="select"
                value={filters.patient_id || ''}
                onChange={(e) => handleFilterChange('patient_id', e.target.value)}
              >
                <option value="">All Patients</option>
                {patients.map(p => (
                  <option key={p.id} value={p.id}>{p.name} - {p.owner_name}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Record Type</label>
              <select 
                className="select"
                value={filters.record_type || ''}
                onChange={(e) => handleFilterChange('record_type', e.target.value)}
              >
                <option value="">All</option>
                {RECORD_TYPE_OPTIONS.map(t => (
                  <option key={t} value={t}>{t.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">From Date</label>
              <input 
                type="date"
                className="input"
                value={filters.date_from || ''}
                onChange={(e) => handleFilterChange('date_from', e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">To Date</label>
              <input 
                type="date"
                className="input"
                value={filters.date_to || ''}
                onChange={(e) => handleFilterChange('date_to', e.target.value)}
              />
            </div>
          </div>

          {records.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📋</div>
              <h3 className="empty-state-title">No medical records found</h3>
              <p className="empty-state-text">Create your first medical record</p>
              <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
                Add Record
              </button>
            </div>
          ) : (
            <DataTable 
              data={records} 
              columns={columns}
              onRowClick={(row) => navigate(`/medical-records/${row.id}`)}
            />
          )}
        </div>
      </div>

      {(showCreateModal || editingRecord) && (
        <div className="modal-overlay" onClick={() => {
          setShowCreateModal(false)
          setEditingRecord(null)
        }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingRecord ? 'Edit Medical Record' : 'Create New Medical Record'}
              </h3>
              <button 
                className="modal-close"
                onClick={() => {
                  setShowCreateModal(false)
                  setEditingRecord(null)
                }}
              >
                ×
              </button>
            </div>
            <div className="modal-content">
              <form onSubmit={editingRecord ? handleEditSubmit : handleCreateSubmit}>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label form-label-required">Patient</label>
                    <select 
                      className="select"
                      value={form.patient_id}
                      onChange={(e) => setForm(prev => ({ ...prev, patient_id: e.target.value }))}
                      required
                    >
                      <option value="">Select patient</option>
                      {patients.map(p => (
                        <option key={p.id} value={p.id}>{p.name} - {p.owner_name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label form-label-required">Doctor</label>
                    <select 
                      className="select"
                      value={form.doctor_id}
                      onChange={(e) => setForm(prev => ({ ...prev, doctor_id: e.target.value }))}
                      required
                    >
                      <option value="">Select doctor</option>
                      {doctors.map(d => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label form-label-required">Record Type</label>
                    <select 
                      className="select"
                      value={form.record_type}
                      onChange={(e) => setForm(prev => ({ ...prev, record_type: e.target.value as any }))}
                      required
                    >
                      {RECORD_TYPE_OPTIONS.map(t => (
                        <option key={t} value={t}>{t.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label form-label-required">Record Date</label>
                    <input 
                      type="date"
                      className="input"
                      value={form.record_date}
                      onChange={(e) => setForm(prev => ({ ...prev, record_date: e.target.value }))}
                      required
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
                    <label className="form-label">Temperature (°C)</label>
                    <input 
                      type="number"
                      step="0.1"
                      className="input"
                      value={form.temperature || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, temperature: e.target.value ? Number(e.target.value) : undefined }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Heart Rate (bpm)</label>
                    <input 
                      type="number"
                      className="input"
                      value={form.heart_rate || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, heart_rate: e.target.value ? Number(e.target.value) : undefined }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Respiratory Rate</label>
                    <input 
                      type="number"
                      className="input"
                      value={form.respiratory_rate || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, respiratory_rate: e.target.value ? Number(e.target.value) : undefined }))}
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Chief Complaint</label>
                    <input 
                      type="text"
                      className="input"
                      value={form.chief_complaint || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, chief_complaint: e.target.value }))}
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Diagnosis</label>
                    <input 
                      type="text"
                      className="input"
                      value={form.diagnosis || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, diagnosis: e.target.value }))}
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Examination Notes</label>
                    <textarea 
                      className="textarea"
                      rows={3}
                      value={form.examination_notes || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, examination_notes: e.target.value }))}
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Treatment</label>
                    <textarea 
                      className="textarea"
                      rows={3}
                      value={form.treatment || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, treatment: e.target.value }))}
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Medications</label>
                    <textarea 
                      className="textarea"
                      rows={3}
                      value={form.medications || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, medications: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">
                      <input 
                        type="checkbox"
                        className="checkbox"
                        checked={form.follow_up_required || false}
                        onChange={(e) => setForm(prev => ({ ...prev, follow_up_required: e.target.checked }))}
                      />
                      Follow-up Required
                    </label>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Follow-up Date</label>
                    <input 
                      type="date"
                      className="input"
                      value={form.follow_up_date || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, follow_up_date: e.target.value }))}
                      disabled={!form.follow_up_required}
                    />
                  </div>
                </div>
                <div className="form-actions">
                  <button 
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setShowCreateModal(false)
                      setEditingRecord(null)
                    }}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {editingRecord ? 'Update' : 'Create'} Record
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