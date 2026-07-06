import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import DataTable from '../components/DataTable'
import type { MedicalRecordResponse, MedicalRecordRequest, MedicalRecordListParams, PatientResponse } from '../types'
import { RECORD_TYPE_OPTIONS } from '../types'
import { get_medical_records, create_medical_record, update_medical_record, delete_medical_record, get_patients } from '../api-client'

export default function MedicalRecordsPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [records, setRecords] = useState<MedicalRecordResponse[]>([])
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingRecord, setEditingRecord] = useState<MedicalRecordResponse | null>(null)
  const [filters, setFilters] = useState<MedicalRecordListParams>({
    patient_id: searchParams.get('patient_id') || undefined,
    record_type: []
  })
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 })

  const [createForm, setCreateForm] = useState<MedicalRecordRequest>({
    patient_id: '',
    record_type: 'consultation',
    record_date: new Date().toISOString().split('T')[0],
    provider_name: '',
    department: '',
    description: '',
    diagnosis_codes: '',
    procedure_codes: '',
    medications: '',
    lab_values: '',
    imaging_results: '',
    follow_up_required: false,
    follow_up_date: null
  })

  const [editForm, setEditForm] = useState<MedicalRecordRequest | null>(null)

  const loadRecords = async (params: MedicalRecordListParams = {}) => {
    setLoading(true)
    setError(null)
    try {
      const response = await get_medical_records(params)
      setRecords(response.items)
      setPagination({
        page: response.page,
        pages: response.pages,
        total: response.total
      })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadPatients = async () => {
    try {
      const response = await get_patients({ page_size: 100 })
      setPatients(response.items)
    } catch (err) {
      console.error('Failed to load patients:', err)
    }
  }

  useEffect(() => {
    loadPatients()
  }, [])

  useEffect(() => {
    loadRecords(filters)
  }, [filters])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newRecord = await create_medical_record(createForm)
      setRecords(prev => [newRecord, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        patient_id: '',
        record_type: 'consultation',
        record_date: new Date().toISOString().split('T')[0],
        provider_name: '',
        department: '',
        description: '',
        diagnosis_codes: '',
        procedure_codes: '',
        medications: '',
        lab_values: '',
        imaging_results: '',
        follow_up_required: false,
        follow_up_date: null
      })
      setToast('Medical record created successfully')
      setTimeout(() => setToast(null), 3000)
    } catch (err) {
      setToast((err as Error).message)
      setTimeout(() => setToast(null), 3000)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingRecord || !editForm) return
    
    try {
      const updatedRecord = await update_medical_record(editingRecord.id, editForm)
      setRecords(prev => prev.map(r => r.id === updatedRecord.id ? updatedRecord : r))
      setShowEditModal(false)
      setEditingRecord(null)
      setEditForm(null)
      setToast('Medical record updated successfully')
      setTimeout(() => setToast(null), 3000)
    } catch (err) {
      setToast((err as Error).message)
      setTimeout(() => setToast(null), 3000)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this medical record?')) return
    
    try {
      await delete_medical_record(id)
      setRecords(prev => prev.filter(r => r.id !== id))
      setToast('Medical record deleted successfully')
      setTimeout(() => setToast(null), 3000)
    } catch (err) {
      setToast((err as Error).message)
      setTimeout(() => setToast(null), 3000)
    }
  }

  const handleEdit = (record: MedicalRecordResponse) => {
    setEditingRecord(record)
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

  const getRecordTypePill = (type: string) => {
    const className = `pill pill-${type.replace('_', '-')}`
    return <span className={className}>{type.charAt(0).toUpperCase() + type.slice(1).replace('_', ' ')}</span>
  }

  const handleRecordTypeFilterChange = (type: string, checked: boolean) => {
    setFilters(prev => ({
      ...prev,
      record_type: checked 
        ? [...(prev.record_type || []), type as any]
        : (prev.record_type || []).filter(t => t !== type)
    }))
  }

  const columns = [
    {
      key: 'patient_name' as keyof MedicalRecordResponse,
      header: 'Patient'
    },
    {
      key: 'record_date' as keyof MedicalRecordResponse,
      header: 'Record Date',
      render: (value: MedicalRecordResponse[keyof MedicalRecordResponse]) => 
        new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'record_type' as keyof MedicalRecordResponse,
      header: 'Type',
      render: (value: MedicalRecordResponse[keyof MedicalRecordResponse]) => getRecordTypePill(String(value))
    },
    {
      key: 'provider_name' as keyof MedicalRecordResponse,
      header: 'Provider'
    },
    {
      key: 'department' as keyof MedicalRecordResponse,
      header: 'Department'
    },
    {
      key: 'description' as keyof MedicalRecordResponse,
      header: 'Description',
      render: (value: MedicalRecordResponse[keyof MedicalRecordResponse]) => {
        const description = String(value || '')
        return description.length > 50 ? description.substring(0, 50) + '...' : description
      }
    },
    {
      key: 'follow_up_required' as keyof MedicalRecordResponse,
      header: 'Follow-up',
      render: (value: MedicalRecordResponse[keyof MedicalRecordResponse]) => 
        value ? '✓' : ''
    },
    {
      key: 'id' as keyof MedicalRecordResponse,
      header: 'Actions',
      render: (value: MedicalRecordResponse[keyof MedicalRecordResponse], row: MedicalRecordResponse) => (
        <div className="actions">
          <button 
            className="btn btn-secondary" 
            onClick={() => navigate(`/medical-records/${row.id}`)}
          >
            View Details
          </button>
          <button 
            className="icon-btn" 
            onClick={() => handleEdit(row)}
            title="Edit"
          >
            ✏️
          </button>
          <button 
            className="icon-btn" 
            onClick={() => handleDelete(row.id)}
            title="Delete"
          >
            🗑️
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Medical Records</h1>
        <button 
          className="btn btn-primary" 
          onClick={() => setShowCreateModal(true)}
        >
          + Add Record
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Patient</label>
          <select
            className="select"
            value={filters.patient_id || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, patient_id: e.target.value || undefined }))}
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
          <label className="filter-label">Date From</label>
          <input
            type="date"
            className="input"
            value={filters.date_from || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, date_from: e.target.value || undefined }))}
          />
        </div>
        
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input
            type="date"
            className="input"
            value={filters.date_to || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, date_to: e.target.value || undefined }))}
          />
        </div>
        
        <div className="filter-group">
          <label className="filter-label">Record Type</label>
          <div className="checkbox-group">
            {RECORD_TYPE_OPTIONS.map(type => (
              <div key={type} className="checkbox-item">
                <input
                  type="checkbox"
                  id={`type-${type}`}
                  className="form-checkbox"
                  checked={(filters.record_type || []).includes(type)}
                  onChange={(e) => handleRecordTypeFilterChange(type, e.target.checked)}
                />
                <label htmlFor={`type-${type}`}>
                  {type.charAt(0).toUpperCase() + type.slice(1).replace('_', ' ')}
                </label>
              </div>
            ))}
          </div>
        </div>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <DataTable
        data={records}
        columns={columns}
        loading={loading}
        emptyMessage="No medical records found"
      />

      {pagination.pages > 1 && (
        <div className="pagination">
          <button 
            className="btn btn-secondary" 
            disabled={pagination.page === 1}
            onClick={() => setFilters(prev => ({ ...prev, page: pagination.page - 1 }))}
          >
            Previous
          </button>
          <span className="page-info">
            Page {pagination.page} of {pagination.pages} ({pagination.total} total)
          </span>
          <button 
            className="btn btn-secondary" 
            disabled={pagination.page === pagination.pages}
            onClick={() => setFilters(prev => ({ ...prev, page: pagination.page + 1 }))}
          >
            Next
          </button>
        </div>
      )}

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Create Medical Record</h2>
              <button 
                className="icon-btn" 
                onClick={() => setShowCreateModal(false)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Patient *</label>
                  <select
                    className="form-input"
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
                  <label className="form-label">Record Type *</label>
                  <select
                    className="form-input"
                    value={createForm.record_type}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, record_type: e.target.value as any }))}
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
                    value={createForm.record_date}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, record_date: e.target.value }))}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Provider Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.provider_name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, provider_name: e.target.value }))}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.department}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, department: e.target.value }))}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Description *</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.description}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Follow-up Required</label>
                  <input
                    type="checkbox"
                    className="form-checkbox"
                    checked={createForm.follow_up_required}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, follow_up_required: e.target.checked }))}
                  />
                </div>
                
                {createForm.follow_up_required && (
                  <div className="form-group">
                    <label className="form-label">Follow-up Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={createForm.follow_up_date || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, follow_up_date: e.target.value || null }))}
                    />
                  </div>
                )}
              </div>
              
              <div className="form-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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