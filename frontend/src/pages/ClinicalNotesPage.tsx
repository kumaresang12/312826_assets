import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_clinical_notes, create_clinical_note, update_clinical_note, delete_clinical_note, get_patients, get_providers } from '../api-client'
import type { ClinicalNoteResponse, ClinicalNoteListParams, CreateClinicalNoteRequest, UpdateClinicalNoteRequest, PatientResponse, ProviderResponse } from '../types'
import { NOTE_TYPE_OPTIONS } from '../types'

export default function ClinicalNotesPage() {
  const [notes, setNotes] = useState<ClinicalNoteResponse[]>([])
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [providers, setProviders] = useState<ProviderResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingNote, setEditingNote] = useState<ClinicalNoteResponse | null>(null)
  const [createForm, setCreateForm] = useState<CreateClinicalNoteRequest>({
    patient_id: '',
    provider_id: '',
    note_type: 'progress',
    content: '',
    diagnosis: null,
    treatment_plan: null
  })
  const [editForm, setEditForm] = useState<UpdateClinicalNoteRequest | null>(null)
  const [searchParams, setSearchParams] = useSearchParams()
  const [filters, setFilters] = useState<ClinicalNoteListParams>({
    patient_id: searchParams.get('patient_id') || '',
    provider_id: searchParams.get('provider_id') || '',
    note_type: (searchParams.get('note_type') as any) || '',
    date_from: searchParams.get('date_from') || '',
    date_to: searchParams.get('date_to') || '',
    page: Number(searchParams.get('page')) || 1,
    page_size: 20
  })
  const navigate = useNavigate()

  const loadNotes = async (params: ClinicalNoteListParams = filters) => {
    try {
      setLoading(true)
      setError(null)
      const cleanParams = Object.fromEntries(
        Object.entries(params).filter(([_, v]) => v !== '' && v !== null && v !== undefined)
      )
      const data = await get_clinical_notes(cleanParams)
      setNotes(data.notes)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadPatients = async () => {
    try {
      const data = await get_patients({ page_size: 100 })
      setPatients(data.patients)
    } catch (err) {
      console.error('Failed to load patients:', err)
    }
  }

  const loadProviders = async () => {
    try {
      const data = await get_providers({ status: 'active' })
      setProviders(data.providers)
    } catch (err) {
      console.error('Failed to load providers:', err)
    }
  }

  useEffect(() => {
    loadNotes()
    loadPatients()
    loadProviders()
  }, [])

  useEffect(() => {
    loadNotes(filters)
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== '' && v !== null && v !== undefined) {
        params.set(k, String(v))
      }
    })
    setSearchParams(params)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await create_clinical_note(createForm)
      setShowCreateModal(false)
      setCreateForm({
        patient_id: '',
        provider_id: '',
        note_type: 'progress',
        content: '',
        diagnosis: null,
        treatment_plan: null
      })
      setToast('Clinical note created successfully')
      loadNotes()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingNote || !editForm) return
    try {
      await update_clinical_note(editingNote.id, editForm)
      setShowEditModal(false)
      setEditingNote(null)
      setEditForm(null)
      setToast('Clinical note updated successfully')
      loadNotes()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (note: ClinicalNoteResponse) => {
    if (!window.confirm('Are you sure you want to delete this clinical note?')) {
      return
    }
    try {
      await delete_clinical_note(note.id)
      setToast('Clinical note deleted successfully')
      loadNotes()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = (note: ClinicalNoteResponse) => {
    setEditingNote(note)
    setEditForm({
      patient_id: note.patient_id,
      provider_id: note.provider_id,
      note_type: note.note_type,
      content: note.content,
      diagnosis: note.diagnosis,
      treatment_plan: note.treatment_plan
    })
    setShowEditModal(true)
  }

  const getStatusPill = (noteType: string) => {
    switch (noteType) {
      case 'progress': return <span className="status-pill status-progress">Progress</span>
      case 'consultation': return <span className="status-pill status-consultation">Consultation</span>
      case 'discharge': return <span className="status-pill status-discharge">Discharge</span>
      case 'admission': return <span className="status-pill status-admission">Admission</span>
      default: return <span className="status-pill status-progress">{noteType}</span>
    }
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString()
  }

  const truncateText = (text: string | null, maxLength: number) => {
    if (!text) return ''
    return text.length > maxLength ? `${text.slice(0, maxLength)}...` : text
  }

  const columns: Column<ClinicalNoteResponse>[] = [
    {
      key: 'created_at',
      header: 'Date',
      render: (value) => formatDate(String(value))
    },
    { key: 'patient_name', header: 'Patient Name' },
    { key: 'provider_name', header: 'Provider Name' },
    {
      key: 'note_type',
      header: 'Note Type',
      render: (value) => getStatusPill(String(value))
    },
    {
      key: 'diagnosis',
      header: 'Diagnosis',
      render: (value) => truncateText(String(value), 50)
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            className="btn btn-sm btn-primary"
            onClick={() => navigate(`/clinical-notes/${row.id}`)}
          >
            View Details
          </button>
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => handleEdit(row)}
          >
            Edit
          </button>
          <button
            className="btn btn-sm btn-danger"
            onClick={() => handleDelete(row)}
          >
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Clinical Notes</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => loadNotes()}>
            Refresh
          </button>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Add Note
          </button>
        </div>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Filters</h3>
        </div>
        <div className="card-content">
          <div className="filters">
            <div className="form-group">
              <label className="form-label">Patient</label>
              <select
                className="form-select"
                value={filters.patient_id || ''}
                onChange={(e) => setFilters({ ...filters, patient_id: e.target.value })}
              >
                <option value="">All Patients</option>
                {patients.map(patient => (
                  <option key={patient.id} value={patient.id}>
                    {patient.first_name} {patient.last_name} (MRN: {patient.mrn})
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Provider</label>
              <select
                className="form-select"
                value={filters.provider_id || ''}
                onChange={(e) => setFilters({ ...filters, provider_id: e.target.value })}
              >
                <option value="">All Providers</option>
                {providers.map(provider => (
                  <option key={provider.id} value={provider.id}>{provider.full_name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Note Type</label>
              <select
                className="form-select"
                value={filters.note_type || ''}
                onChange={(e) => setFilters({ ...filters, note_type: e.target.value as any })}
              >
                <option value="">All Types</option>
                {NOTE_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Date From</label>
              <input
                type="date"
                className="form-input"
                value={filters.date_from || ''}
                onChange={(e) => setFilters({ ...filters, date_from: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Date To</label>
              <input
                type="date"
                className="form-input"
                value={filters.date_to || ''}
                onChange={(e) => setFilters({ ...filters, date_to: e.target.value })}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Clinical Notes</h3>
        </div>
        <div className="card-content">
          {loading ? (
            <div className="loading">Loading clinical notes...</div>
          ) : (
            <DataTable data={notes} columns={columns} />
          )}
        </div>
      </div>

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Add New Clinical Note</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid">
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
                          {patient.first_name} {patient.last_name} (MRN: {patient.mrn})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Provider *</label>
                    <select
                      className="form-select"
                      required
                      value={createForm.provider_id}
                      onChange={(e) => setCreateForm({ ...createForm, provider_id: e.target.value })}
                    >
                      <option value="">Select Provider</option>
                      {providers.map(provider => (
                        <option key={provider.id} value={provider.id}>{provider.full_name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Note Type *</label>
                    <select
                      className="form-select"
                      required
                      value={createForm.note_type}
                      onChange={(e) => setCreateForm({ ...createForm, note_type: e.target.value as any })}
                    >
                      {NOTE_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Content *</label>
                    <textarea
                      className="form-textarea"
                      required
                      minLength={10}
                      value={createForm.content}
                      onChange={(e) => setCreateForm({ ...createForm, content: e.target.value })}
                      style={{ minHeight: '6rem' }}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Diagnosis</label>
                    <textarea
                      className="form-textarea"
                      value={createForm.diagnosis || ''}
                      onChange={(e) => setCreateForm({ ...createForm, diagnosis: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Treatment Plan</label>
                    <textarea
                      className="form-textarea"
                      value={createForm.treatment_plan || ''}
                      onChange={(e) => setCreateForm({ ...createForm, treatment_plan: e.target.value || null })}
                      style={{ minHeight: '6rem' }}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Note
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
              <h3 className="modal-title">Edit Clinical Note</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Patient *</label>
                    <select
                      className="form-select"
                      required
                      value={editForm.patient_id}
                      onChange={(e) => setEditForm({ ...editForm, patient_id: e.target.value })}
                    >
                      <option value="">Select Patient</option>
                      {patients.map(patient => (
                        <option key={patient.id} value={patient.id}>
                          {patient.first_name} {patient.last_name} (MRN: {patient.mrn})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Provider *</label>
                    <select
                      className="form-select"
                      required
                      value={editForm.provider_id}
                      onChange={(e) => setEditForm({ ...editForm, provider_id: e.target.value })}
                    >
                      <option value="">Select Provider</option>
                      {providers.map(provider => (
                        <option key={provider.id} value={provider.id}>{provider.full_name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Note Type *</label>
                    <select
                      className="form-select"
                      required
                      value={editForm.note_type}
                      onChange={(e) => setEditForm({ ...editForm, note_type: e.target.value as any })}
                    >
                      {NOTE_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Content *</label>
                    <textarea
                      className="form-textarea"
                      required
                      minLength={10}
                      value={editForm.content}
                      onChange={(e) => setEditForm({ ...editForm, content: e.target.value })}
                      style={{ minHeight: '6rem' }}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Diagnosis</label>
                    <textarea
                      className="form-textarea"
                      value={editForm.diagnosis || ''}
                      onChange={(e) => setEditForm({ ...editForm, diagnosis: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Treatment Plan</label>
                    <textarea
                      className="form-textarea"
                      value={editForm.treatment_plan || ''}
                      onChange={(e) => setEditForm({ ...editForm, treatment_plan: e.target.value || null })}
                      style={{ minHeight: '6rem' }}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Note
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  )
}