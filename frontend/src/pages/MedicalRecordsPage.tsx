import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_medical_records, create_medical_record, update_medical_record, delete_medical_record, get_patients, get_providers } from '../api-client'
import type { MedicalRecordResponse, MedicalRecordCreate, MedicalRecordUpdate, MedicalRecordListParams, PatientResponse, ProviderResponse } from '../types'
import { RECORD_TYPE_OPTIONS } from '../types'

function MedicalRecordsPage() {
  const [records, setRecords] = useState<MedicalRecordResponse[]>([])
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [providers, setProviders] = useState<ProviderResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<MedicalRecordListParams>({ page: 1, page_size: 20 })
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [editingRecord, setEditingRecord] = useState<MedicalRecordResponse | null>(null)
  const [viewingRecord, setViewingRecord] = useState<MedicalRecordResponse | null>(null)
  const [selectedTypes, setSelectedTypes] = useState<string[]>([])
  const [createForm, setCreateForm] = useState<MedicalRecordCreate>({
    patient_id: '',
    record_type: 'soap_note',
    content: {},
    notes: '',
    provider_id: ''
  })
  const [editForm, setEditForm] = useState<MedicalRecordUpdate | null>(null)

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)
      const [recordsRes, patientsRes, providersRes] = await Promise.all([
        get_medical_records({ ...filters, record_type: selectedTypes.length > 0 ? selectedTypes : undefined }),
        get_patients({ page_size: 1000 }),
        get_providers({ page_size: 1000 })
      ])
      setRecords(recordsRes.items)
      setPatients(patientsRes.items)
      setProviders(providersRes.items)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [filters, selectedTypes])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newRecord = await create_medical_record(createForm)
      setRecords(prev => [newRecord, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        patient_id: '',
        record_type: 'soap_note',
        content: {},
        notes: '',
        provider_id: ''
      })
      setToast('Medical record created successfully')
    } catch (err) {
      setToast((err as Error).message)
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
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (record: MedicalRecordResponse) => {
    if (!window.confirm('Are you sure you want to delete this medical record?')) return
    try {
      await delete_medical_record(record.id)
      setRecords(prev => prev.filter(r => r.id !== record.id))
      setToast('Medical record deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = (record: MedicalRecordResponse) => {
    setEditingRecord(record)
    setEditForm({
      content: record.content,
      notes: record.notes
    })
    setShowEditModal(true)
  }

  const handleViewDetails = (record: MedicalRecordResponse) => {
    setViewingRecord(record)
    setShowDetailModal(true)
  }

  const handleTypeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const type = e.target.value
    if (e.target.checked) {
      setSelectedTypes(prev => [...prev, type])
    } else {
      setSelectedTypes(prev => prev.filter(t => t !== type))
    }
  }

  const columns: Column<MedicalRecordResponse>[] = [
    {
      key: 'created_at',
      header: 'Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    { key: 'patient_name', header: 'Patient Name' },
    {
      key: 'record_type',
      header: 'Record Type',
      render: (value) => (
        <span className={`status-pill record-type-${value}`}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    { key: 'provider_name', header: 'Provider Name' },
    {
      key: 'notes',
      header: 'Notes Preview',
      render: (value) => {
        const notes = String(value || '')
        return notes.length > 50 ? notes.slice(0, 50) + '...' : notes
      }
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="action-btn" onClick={() => handleViewDetails(row)}>
            View Details
          </button>
          <button className="action-btn" onClick={() => handleEdit(row)}>
            Edit
          </button>
          <button className="action-btn" onClick={() => handleDelete(row)}>
            Delete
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
            className="form-select"
            value={filters.patient_id || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, patient_id: e.target.value || undefined, page: 1 }))}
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
            className="form-input"
            value={filters.date_from || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, date_from: e.target.value || undefined, page: 1 }))}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input
            type="date"
            className="form-input"
            value={filters.date_to || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, date_to: e.target.value || undefined, page: 1 }))}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Record Type</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '4px' }}>
            {RECORD_TYPE_OPTIONS.map(type => (
              <label key={type} style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.875rem' }}>
                <input
                  type="checkbox"
                  value={type}
                  checked={selectedTypes.includes(type)}
                  onChange={handleTypeChange}
                />
                {type.replace('_', ' ')}
              </label>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="card">
          <div className="card-content" style={{ color: 'var(--danger-color)' }}>
            {error}
          </div>
        </div>
      )}

      <DataTable
        data={records}
        columns={columns}
        loading={loading}
        emptyMessage="No medical records found"
      />

      <div className="pagination">
        <button
          onClick={() => setFilters(prev => ({ ...prev, page: Math.max(1, (prev.page || 1) - 1) }))}
          disabled={!filters.page || filters.page <= 1}
        >
          Previous
        </button>
        <span>Page {filters.page || 1}</span>
        <button
          onClick={() => setFilters(prev => ({ ...prev, page: (prev.page || 1) + 1 }))}
          disabled={records.length < (filters.page_size || 20)}
        >
          Next
        </button>
      </div>

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Create Medical Record</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Patient</label>
                  <select
                    className="form-select"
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
                  <label className="form-label">Provider</label>
                  <select
                    className="form-select"
                    value={createForm.provider_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, provider_id: e.target.value }))}
                  >
                    <option value="">Select Provider</option>
                    {providers.map(provider => (
                      <option key={provider.id} value={provider.id}>
                        {provider.first_name} {provider.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Record Type</label>
                  <select
                    className="form-select"
                    value={createForm.record_type}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, record_type: e.target.value as any }))}
                    required
                  >
                    {RECORD_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Content (JSON)</label>
                  <textarea
                    className="form-textarea"
                    value={JSON.stringify(createForm.content, null, 2)}
                    onChange={(e) => {
                      try {
                        const parsed = JSON.parse(e.target.value)
                        setCreateForm(prev => ({ ...prev, content: parsed }))
                      } catch {}
                    }}
                    placeholder='{"key": "value"}'
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.notes}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, notes: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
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

      {showEditModal && editingRecord && editForm && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Medical Record</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Content (JSON)</label>
                  <textarea
                    className="form-textarea"
                    value={JSON.stringify(editForm.content || {}, null, 2)}
                    onChange={(e) => {
                      try {
                        const parsed = JSON.parse(e.target.value)
                        setEditForm(prev => prev ? ({ ...prev, content: parsed }) : null)
                      } catch {}
                    }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.notes || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, notes: e.target.value }) : null)}
                  />
                </div>
              </div>
              <div className="modal-footer">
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
      )}

      {showDetailModal && viewingRecord && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Medical Record Details</h2>
              <button className="modal-close" onClick={() => setShowDetailModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <strong>Patient:</strong> {viewingRecord.patient_name}
              </div>
              <div className="form-group">
                <strong>Provider:</strong> {viewingRecord.provider_name}
              </div>
              <div className="form-group">
                <strong>Type:</strong> {viewingRecord.record_type.replace('_', ' ')}
              </div>
              <div className="form-group">
                <strong>Date:</strong> {new Date(viewingRecord.created_at).toLocaleDateString()}
              </div>
              <div className="form-group">
                <strong>Content:</strong>
                <pre style={{ background: 'var(--gray-50)', padding: '1rem', borderRadius: '4px', fontSize: '0.875rem', whiteSpace: 'pre-wrap' }}>
                  {JSON.stringify(viewingRecord.content, null, 2)}
                </pre>
              </div>
              {viewingRecord.notes && (
                <div className="form-group">
                  <strong>Notes:</strong>
                  <p style={{ marginTop: '0.5rem' }}>{viewingRecord.notes}</p>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setShowDetailModal(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('error') ? 'error' : ''}`}>
          {toast}
        </div>
      )}
    </div>
  )
}

export default MedicalRecordsPage