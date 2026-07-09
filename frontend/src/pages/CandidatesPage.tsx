import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_candidates, create_candidate, update_candidate } from '../api-client'
import type { CandidateResponse, CandidateCreate, CandidateUpdate, CandidateListParams, CandidateStatus } from '../types'
import { CANDIDATE_STATUS_OPTIONS } from '../types'

export default function CandidatesPage() {
  const [candidates, setCandidates] = useState<CandidateResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<CandidateListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingCandidate, setEditingCandidate] = useState<CandidateResponse | null>(null)
  const [createForm, setCreateForm] = useState<CandidateCreate>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    position: ''
  })
  const [editForm, setEditForm] = useState<CandidateUpdate>({})
  const [toast, setToast] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const loadCandidates = async (params: CandidateListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_candidates(params)
      setCandidates(response.items)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCandidates(filters)
  }, [filters])

  const handleFilterChange = (key: keyof CandidateListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value
    }))
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const newCandidate = await create_candidate(createForm)
      setCandidates(prev => [newCandidate, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        position: ''
      })
      setToast('Candidate created successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingCandidate) return
    setSubmitting(true)
    try {
      const updatedCandidate = await update_candidate(editingCandidate.id, editForm)
      setCandidates(prev => prev.map(c => c.id === updatedCandidate.id ? updatedCandidate : c))
      setShowEditModal(false)
      setEditingCandidate(null)
      setEditForm({})
      setToast('Candidate updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (candidate: CandidateResponse) => {
    setEditingCandidate(candidate)
    setEditForm({
      first_name: candidate.first_name,
      last_name: candidate.last_name,
      phone: candidate.phone,
      position: candidate.position,
      department: candidate.department,
      start_date: candidate.start_date || undefined,
      manager_email: candidate.manager_email || undefined,
      status: candidate.status
    })
    setShowEditModal(true)
  }

  const handleStatusChange = async (candidate: CandidateResponse, status: CandidateStatus) => {
    try {
      const updated = await update_candidate(candidate.id, { status })
      setCandidates(prev => prev.map(c => c.id === updated.id ? updated : c))
      setToast('Status updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const columns: Column<CandidateResponse>[] = [
    {
      key: 'first_name',
      header: 'Name',
      render: (_, row) => `${row.first_name} ${row.last_name}`
    },
    { key: 'email', header: 'Email' },
    { key: 'position', header: 'Position' },
    { key: 'department', header: 'Department' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          value={value as string}
          onChange={(e) => handleStatusChange(row, e.target.value as CandidateStatus)}
          className="select"
        >
          {CANDIDATE_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status.replace('_', ' ')}</option>
          ))}
        </select>
      )
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(value as string).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button onClick={() => handleEdit(row)} className="btn btn-sm btn-secondary">
          Edit
        </button>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Candidates</h1>
        <p className="page-description">Manage candidate registrations and onboarding status</p>
      </div>

      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input
              type="text"
              className="input"
              placeholder="Search candidates..."
              value={filters.search || ''}
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="select"
              value={filters.status || ''}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">All statuses</option>
              {CANDIDATE_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
            + New Candidate
          </button>
          <button onClick={() => loadCandidates(filters)} className="btn btn-secondary">
            Refresh
          </button>
        </div>
        <DataTable data={candidates} columns={columns} loading={loading} />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create New Candidate</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">First Name <span className="form-required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.first_name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, first_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name <span className="form-required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.last_name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, last_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email <span className="form-required">*</span></label>
                  <input
                    type="email"
                    className="form-input"
                    value={createForm.email}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone <span className="form-required">*</span></label>
                  <input
                    type="tel"
                    className="form-input"
                    value={createForm.phone}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, phone: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Position <span className="form-required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.position}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, position: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.department || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, department: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.start_date || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, start_date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Manager Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={createForm.manager_email || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, manager_email: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn btn-primary">
                  {submitting ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingCandidate && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Candidate</h2>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.first_name || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, first_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.last_name || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, last_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={editForm.phone || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Position</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.position || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, position: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.department || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, department: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.start_date || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, start_date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Manager Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={editForm.manager_email || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, manager_email: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as CandidateStatus }))}
                  >
                    {CANDIDATE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowEditModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn btn-primary">
                  {submitting ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem', background: 'none', border: 'none' }}>×</button>
        </div>
      )}
    </div>
  )
}