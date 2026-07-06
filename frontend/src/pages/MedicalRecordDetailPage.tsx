import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import type { MedicalRecordResponse, MedicalRecordRequest } from '../types'
import { RECORD_TYPE_OPTIONS } from '../types'
import { get_medical_record, update_medical_record } from '../api-client'

export default function MedicalRecordDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [record, setRecord] = useState<MedicalRecordResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editForm, setEditForm] = useState<MedicalRecordRequest | null>(null)

  const loadRecord = async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    try {
      const response = await get_medical_record(id)
      setRecord(response)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRecord()
  }, [id])

  const handleEdit = () => {
    if (!record) return
    setEditForm({
      patient_id: record.patient_id,
      record_type: record.record_type,
      record_date: record.record_date,
      provider_name: record.provider_name || '',
      department: record.department || '',
      description: record.description,
      diagnosis_codes: record.diagnosis_codes || '',
      procedure_codes: record.procedure_codes || '',
      medications: record.medications || '',
      lab_values: record.lab_values || '',
      imaging_results: record.imaging_results || '',
      follow_up_required: record.follow_up_required,
      follow_up_date: record.follow_up_date
    })
    setShowEditModal(true)
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!record || !editForm) return
    
    try {
      const updatedRecord = await update_medical_record(record.id, editForm)
      setRecord(updatedRecord)
      setShowEditModal(false)
      setEditForm(null)
      setToast('Medical record updated successfully')
      setTimeout(() => setToast(null), 3000)
    } catch (err) {
      setToast((err as Error).message)
      setTimeout(() => setToast(null), 3000)
    }
  }

  const getRecordTypePill = (type: string) => {
    const className = `pill pill-${type.replace('_', '-')}`
    return <span className={className}>{type.charAt(0).toUpperCase() + type.slice(1).replace('_', ' ')}</span>
  }

  if (loading) {
    return <div className="loading">Loading medical record...</div>
  }

  if (error) {
    return <div className="error">Error loading medical record: {error}</div>
  }

  if (!record) {
    return <div className="error">Medical record not found</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Medical Record Details</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
          <button className="btn btn-primary" onClick={handleEdit}>
            Edit
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Medical Record for {record.patient_name}</h2>
        </div>
        <div className="card-content">
          <div className="detail-grid">
            <div className="detail-field">
              <div className="detail-label">Patient</div>
              <div className="detail-value">{record.patient_name}</div>
            </div>
            
            <div className="detail-field">
              <div className="detail-label">Record Date</div>
              <div className="detail-value">{new Date(record.record_date).toLocaleDateString()}</div>
            </div>
            
            <div className="detail-field">
              <div className="detail-label">Record Type</div>
              <div className="detail-value">{getRecordTypePill(record.record_type)}</div>
            </div>
            
            <div className="detail-field">
              <div className="detail-label">Provider</div>
              <div className="detail-value">{record.provider_name || 'N/A'}</div>
            </div>
            
            <div className="detail-field">
              <div className="detail-label">Department</div>
              <div className="detail-value">{record.department || 'N/A'}</div>
            </div>
            
            <div className="detail-field">
              <div className="detail-label">Follow-up Required</div>
              <div className="detail-value">{record.follow_up_required ? 'Yes' : 'No'}</div>
            </div>
            
            {record.follow_up_date && (
              <div className="detail-field">
                <div className="detail-label">Follow-up Date</div>
                <div className="detail-value">{new Date(record.follow_up_date).toLocaleDateString()}</div>
              </div>
            )}
            
            <div className="detail-field">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(record.created_at).toLocaleString()}</div>
            </div>
            
            <div className="detail-field">
              <div className="detail-label">Last Updated</div>
              <div className="detail-value">{new Date(record.updated_at).toLocaleString()}</div>
            </div>
          </div>
          
          <div className="detail-field" style={{ marginTop: '1rem' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{record.description}</div>
          </div>
          
          {record.diagnosis_codes && (
            <div className="detail-field" style={{ marginTop: '1rem' }}>
              <div className="detail-label">Diagnosis Codes</div>
              <div className="detail-value">{record.diagnosis_codes}</div>
            </div>
          )}
          
          {record.procedure_codes && (
            <div className="detail-field" style={{ marginTop: '1rem' }}>
              <div className="detail-label">Procedure Codes</div>
              <div className="detail-value">{record.procedure_codes}</div>
            </div>
          )}
          
          {record.medications && (
            <div className="detail-field" style={{ marginTop: '1rem' }}>
              <div className="detail-label">Medications</div>
              <div className="detail-value">{record.medications}</div>
            </div>
          )}
          
          {record.lab_values && (
            <div className="detail-field" style={{ marginTop: '1rem' }}>
              <div className="detail-label">Lab Values</div>
              <div className="detail-value">{record.lab_values}</div>
            </div>
          )}
          
          {record.imaging_results && (
            <div className="detail-field" style={{ marginTop: '1rem' }}>
              <div className="detail-label">Imaging Results</div>
              <div className="detail-value">{record.imaging_results}</div>
            </div>
          )}
          
          <div style={{ marginTop: '2rem' }}>
            <button 
              className="btn btn-secondary" 
              onClick={() => navigate(`/patients/${record.patient_id}`)}
            >
              View Patient
            </button>
          </div>
        </div>
      </div>

      {showEditModal && editForm && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Medical Record</h2>
              <button 
                className="icon-btn" 
                onClick={() => setShowEditModal(false)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Record Type *</label>
                  <select
                    className="form-input"
                    value={editForm.record_type}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, record_type: e.target.value as any } : null)}
                    required
                  >
                    {RECORD_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>
                        {type.charAt(0).toUpperCase() + type.slice(1).replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Record Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.record_date}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, record_date: e.target.value } : null)}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Provider Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.provider_name}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, provider_name: e.target.value } : null)}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Description *</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.description}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, description: e.target.value } : null)}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Follow-up Required</label>
                  <input
                    type="checkbox"
                    className="form-checkbox"
                    checked={editForm.follow_up_required}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, follow_up_required: e.target.checked } : null)}
                  />
                </div>
                
                {editForm.follow_up_required && (
                  <div className="form-group">
                    <label className="form-label">Follow-up Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={editForm.follow_up_date || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, follow_up_date: e.target.value || null } : null)}
                    />
                  </div>
                )}
              </div>
              
              <div className="form-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}