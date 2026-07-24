import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_medical_record, update_medical_record, get_doctors, get_patients } from '../api-client'
import type { MedicalRecordResponse, MedicalRecordRequest, DoctorResponse, PatientResponse } from '../types'
import { RECORD_TYPE_OPTIONS } from '../types'

export default function MedicalRecordDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [record, setRecord] = useState<MedicalRecordResponse | null>(null)
  const [doctors, setDoctors] = useState<DoctorResponse[]>([])
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [form, setForm] = useState<MedicalRecordRequest>({
    patient_id: '',
    doctor_id: '',
    record_type: 'examination',
    record_date: '',
    follow_up_required: false
  })

  const loadData = async () => {
    if (!id) return
    try {
      setError(null)
      const [recordData, doctorsData, patientsData] = await Promise.all([
        get_medical_record(id),
        get_doctors(),
        get_patients({ page_size: 1000 })
      ])
      setRecord(recordData)
      setDoctors(doctorsData.doctors)
      setPatients(patientsData.patients)
      setForm(recordData)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!record) return
    try {
      const updated = await update_medical_record(record.id, form)
      setRecord(updated)
      setShowEditModal(false)
      setToast('Medical record updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  if (loading) return <div className="loading">Loading medical record...</div>
  if (error) return <div className="error">{error}</div>
  if (!record) return <div className="error">Medical record not found</div>

  return (
    <div>
      <div className="actions-bar">
        <div className="actions-left">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <h1 className="page-title">Medical Record</h1>
        </div>
        <div className="actions-right">
          <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>
            Edit Record
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="detail-section-title">Record Information</h3>
          <div className="detail-field">
            <span className="detail-label">Date</span>
            <span className="detail-value">{record.record_date}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Type</span>
            <span className="detail-value">
              <span className={`status-pill record-${record.record_type}`}>
                {record.record_type.replace('_', ' ')}
              </span>
            </span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Patient</span>
            <span className="detail-value">{record.patient_name}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Doctor</span>
            <span className="detail-value">{record.doctor_name}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Created</span>
            <span className="detail-value">{new Date(record.created_at).toLocaleDateString()}</span>
          </div>
        </div>

        <div className="detail-section">
          <h3 className="detail-section-title">Vital Signs</h3>
          <div className="detail-field">
            <span className="detail-label">Weight</span>
            <span className="detail-value">{record.weight ? `${record.weight} kg` : 'Not recorded'}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Temperature</span>
            <span className="detail-value">{record.temperature ? `${record.temperature}°C` : 'Not recorded'}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Heart Rate</span>
            <span className="detail-value">{record.heart_rate ? `${record.heart_rate} bpm` : 'Not recorded'}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Respiratory Rate</span>
            <span className="detail-value">{record.respiratory_rate || 'Not recorded'}</span>
          </div>
        </div>

        {record.chief_complaint && (
          <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
            <h3 className="detail-section-title">Chief Complaint</h3>
            <p style={{ margin: 0, color: 'var(--gray-700)' }}>{record.chief_complaint}</p>
          </div>
        )}

        {record.examination_notes && (
          <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
            <h3 className="detail-section-title">Examination Notes</h3>
            <p style={{ margin: 0, color: 'var(--gray-700)' }}>{record.examination_notes}</p>
          </div>
        )}

        {record.diagnosis && (
          <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
            <h3 className="detail-section-title">Diagnosis</h3>
            <p style={{ margin: 0, color: 'var(--gray-700)' }}>{record.diagnosis}</p>
          </div>
        )}

        {record.treatment && (
          <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
            <h3 className="detail-section-title">Treatment</h3>
            <p style={{ margin: 0, color: 'var(--gray-700)' }}>{record.treatment}</p>
          </div>
        )}

        {record.medications && (
          <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
            <h3 className="detail-section-title">Medications</h3>
            <p style={{ margin: 0, color: 'var(--gray-700)' }}>{record.medications}</p>
          </div>
        )}

        {record.follow_up_required && (
          <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
            <h3 className="detail-section-title">Follow-up</h3>
            <div className="detail-field">
              <span className="detail-label">Follow-up Required</span>
              <span className="detail-value">Yes</span>
            </div>
            {record.follow_up_date && (
              <div className="detail-field">
                <span className="detail-label">Follow-up Date</span>
                <span className="detail-value">{record.follow_up_date}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Medical Record</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-content">
              <form onSubmit={handleEditSubmit}>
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
                  <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Update Record
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}