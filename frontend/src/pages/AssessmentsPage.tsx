import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { ClinicalAssessment, AssessmentCreate, AssessmentUpdate, AssessmentsListParams, ASSESSMENT_STATUS_OPTIONS } from '../types'
import { get_assessments, create_assessment, update_assessment } from '../api-client'

export default function AssessmentsPage() {
  const [assessments, setAssessments] = useState<ClinicalAssessment[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingAssessment, setEditingAssessment] = useState<ClinicalAssessment | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<AssessmentsListParams>({})

  const [createForm, setCreateForm] = useState<AssessmentCreate>({
    admission_id: '',
    assessed_by: '',
    chief_complaint: '',
    vital_signs: {},
    allergies: [],
    current_medications: [],
    medical_history: '',
    physical_exam_findings: '',
    assessment_notes: '',
    care_plan: '',
  })

  const [editForm, setEditForm] = useState<AssessmentUpdate | null>(null)

  useEffect(() => {
    loadData()
  }, [filters])

  const loadData = async () => {
    setLoading(true)
    try {
      const response = await get_assessments(filters)
      setAssessments(response.assessments)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    }
    setLoading(false)
  }

  const handleCreate = async () => {
    try {
      const newAssessment = await create_assessment(createForm)
      setAssessments([newAssessment, ...assessments])
      setShowCreateModal(false)
      setCreateForm({
        admission_id: '',
        assessed_by: '',
        chief_complaint: '',
        vital_signs: {},
        allergies: [],
        current_medications: [],
        medical_history: '',
        physical_exam_findings: '',
        assessment_notes: '',
        care_plan: '',
      })
      setToast('Assessment created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEdit = async () => {
    if (!editingAssessment || !editForm) return
    try {
      const updated = await update_assessment(editingAssessment.id, editForm)
      setAssessments(assessments.map(a => a.id === updated.id ? updated : a))
      setShowEditModal(false)
      setEditingAssessment(null)
      setEditForm(null)
      setToast('Assessment updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openEditModal = (assessment: ClinicalAssessment) => {
    setEditingAssessment(assessment)
    setEditForm({
      status: assessment.status,
      assessed_by: assessment.assessed_by,
      chief_complaint: assessment.chief_complaint,
      vital_signs: assessment.vital_signs,
      allergies: assessment.allergies,
      current_medications: assessment.current_medications,
      medical_history: assessment.medical_history,
      physical_exam_findings: assessment.physical_exam_findings,
      assessment_notes: assessment.assessment_notes,
      care_plan: assessment.care_plan,
    })
    setShowEditModal(true)
  }

  const columns: Column<ClinicalAssessment>[] = [
    { key: 'admission_id', header: 'Admission ID' },
    { key: 'assessed_by', header: 'Assessed By' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => <span className={`badge badge-${value}`}>{String(value)}</span>
    },
    { key: 'chief_complaint', header: 'Chief Complaint' },
    { key: 'assessment_completed_at', header: 'Completed', render: (value) => value ? new Date(String(value)).toLocaleDateString() : 'Pending' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          {row.status === 'pending' && (
            <button 
              className="btn btn-sm btn-success"
              onClick={async () => {
                try {
                  const updated = await update_assessment(row.id, { 
                    status: 'completed',
                    assessment_completed_at: new Date().toISOString()
                  })
                  setAssessments(assessments.map(a => a.id === updated.id ? updated : a))
                  setToast('Assessment completed')
                } catch (e) {
                  setToast((e as Error).message)
                }
              }}
            >
              Complete
            </button>
          )}
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Clinical Assessments</h1>
        <p className="page-subtitle">Track and manage patient clinical assessments</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Filters</h2>
        </div>
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="select"
                value={filters.status || ''}
                onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
              >
                <option value="">All</option>
                {ASSESSMENT_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Admission ID</label>
              <input
                type="text"
                className="input"
                placeholder="Admission ID"
                value={filters.admission_id || ''}
                onChange={(e) => setFilters({ ...filters, admission_id: e.target.value || undefined })}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Actions</label>
              <div>
                <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
                  + Create Assessment
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Assessments</h2>
        </div>
        <div className="card-body">
          <DataTable
            data={assessments}
            columns={columns}
            loading={loading}
            error={error}
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Create Assessment</h3>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Admission ID *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.admission_id}
                  onChange={(e) => setCreateForm({ ...createForm, admission_id: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Chief Complaint</label>
                <textarea
                  className="form-input"
                  rows={3}
                  value={createForm.chief_complaint || ''}
                  onChange={(e) => setCreateForm({ ...createForm, chief_complaint: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Medical History</label>
                <textarea
                  className="form-input"
                  rows={3}
                  value={createForm.medical_history || ''}
                  onChange={(e) => setCreateForm({ ...createForm, medical_history: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Assessment Notes</label>
                <textarea
                  className="form-input"
                  rows={3}
                  value={createForm.assessment_notes || ''}
                  onChange={(e) => setCreateForm({ ...createForm, assessment_notes: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleCreate}>
                Create Assessment
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Assessment</h3>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-input"
                  value={editForm.status || ''}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                >
                  {ASSESSMENT_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Chief Complaint</label>
                <textarea
                  className="form-input"
                  rows={3}
                  value={editForm.chief_complaint || ''}
                  onChange={(e) => setEditForm({ ...editForm, chief_complaint: e.target.value || null })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Medical History</label>
                <textarea
                  className="form-input"
                  rows={3}
                  value={editForm.medical_history || ''}
                  onChange={(e) => setEditForm({ ...editForm, medical_history: e.target.value || null })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleEdit}>
                Update Assessment
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </div>
  )
}