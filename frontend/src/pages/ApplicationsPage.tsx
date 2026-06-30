import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { get_applications, create_application, update_application } from '../api-client'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
import type { ApplicationResponse, ApplicationListParams, ApplicationCreateRequest, ApplicationUpdateRequest } from '../types'
import { APPLICATION_STATUS_OPTIONS } from '../types'

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<ApplicationResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<ApplicationListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingApp, setEditingApp] = useState<ApplicationResponse | null>(null)
  const [createForm, setCreateForm] = useState<ApplicationCreateRequest>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    program: '',
    essay: ''
  })
  const [editForm, setEditForm] = useState<ApplicationUpdateRequest>({})
  const [toast, setToast] = useState<string | null>(null)
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)
  
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const initialFilters: ApplicationListParams = {}
    if (params.get('status')) initialFilters.status = params.get('status')!
    if (params.get('program')) initialFilters.program = params.get('program')!
    if (params.get('search')) initialFilters.search = params.get('search')!
    setFilters(initialFilters)
  }, [location.search])

  useEffect(() => {
    loadApplications()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadApplications = async () => {
    try {
      setLoading(true)
      const response = await get_applications(filters)
      setApplications(response.data)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleFilterChange = (key: keyof ApplicationListParams, value: string) => {
    if (debounce) clearTimeout(debounce)
    
    const newTimer = setTimeout(() => {
      setFilters(prev => ({ ...prev, [key]: value || undefined }))
    }, key === 'search' ? 300 : 0)
    
    setDebounce(newTimer)
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newApp = await create_application(createForm)
      setApplications(prev => [newApp, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        program: '',
        essay: ''
      })
      setToast('Application created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingApp) return
    
    try {
      const updatedApp = await update_application(editingApp.id, editForm)
      setApplications(prev => prev.map(app => app.id === updatedApp.id ? updatedApp : app))
      setShowEditModal(false)
      setEditingApp(null)
      setEditForm({})
      setToast('Application updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleStatusChange = async (app: ApplicationResponse, status: string) => {
    try {
      const updated = await update_application(app.id, { status: status as any })
      setApplications(prev => prev.map(a => a.id === updated.id ? updated : a))
      setToast('Status updated')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openEditModal = (app: ApplicationResponse) => {
    setEditingApp(app)
    setEditForm({
      first_name: app.first_name,
      last_name: app.last_name,
      phone: app.phone,
      address: app.address,
      gpa: app.gpa,
      sat_score: app.sat_score,
      act_score: app.act_score,
      essay: app.essay,
      status: app.status,
      admin_notes: app.admin_notes
    })
    setShowEditModal(true)
  }

  const columns: Column<ApplicationResponse>[] = [
    { key: 'application_number', header: 'Application #' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'program', header: 'Program' },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <select
          value={row.status}
          onChange={(e) => handleStatusChange(row, e.target.value)}
          className={`status-pill status-${row.status}`}
        >
          {APPLICATION_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    { key: 'gpa', header: 'GPA' },
    {
      key: 'submitted_at',
      header: 'Submitted',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-primary" onClick={() => navigate(`/applications/${row.id}`)}>
            View Details
          </button>
          <button className="icon-btn" onClick={() => openEditModal(row)}>
            ✏️
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <p className="page-description">Manage student applications and admissions</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Applications</h2>
          <div className="actions">
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
              + New Application
            </button>
            <button className="icon-btn" onClick={loadApplications}>
              🔄
            </button>
          </div>
        </div>

        <div className="controls">
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={filters.status || ''}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">All</option>
              {APPLICATION_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Program</label>
            <select
              className="form-select"
              value={filters.program || ''}
              onChange={(e) => handleFilterChange('program', e.target.value)}
            >
              <option value="">All Programs</option>
              <option value="Computer Science">Computer Science</option>
              <option value="Engineering">Engineering</option>
              <option value="Business">Business</option>
              <option value="Medicine">Medicine</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Search</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search by name or email..."
              value={filters.search || ''}
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
          </div>
        </div>

        {error && <div className="error">Error: {error}</div>}

        <DataTable
          data={applications}
          columns={columns}
          loading={loading}
          emptyMessage="No applications found"
        />
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">New Application</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.first_name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, first_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.last_name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, last_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    required
                    value={createForm.email}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={createForm.phone}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Program *</label>
                  <select
                    className="form-select"
                    required
                    value={createForm.program}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, program: e.target.value }))}
                  >
                    <option value="">Select Program</option>
                    <option value="Computer Science">Computer Science</option>
                    <option value="Engineering">Engineering</option>
                    <option value="Business">Business</option>
                    <option value="Medicine">Medicine</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">GPA</label>
                  <input
                    type="number"
                    className="form-input"
                    step="0.01"
                    min="0"
                    max="4"
                    value={createForm.gpa || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, gpa: Number(e.target.value) || undefined }))}
                  />
                </div>
                <div className="form-group form-grid-full">
                  <label className="form-label">Essay *</label>
                  <textarea
                    className="form-textarea"
                    required
                    value={createForm.essay}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, essay: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Submit Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingApp && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Application</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-grid">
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
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    {APPLICATION_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">GPA</label>
                  <input
                    type="number"
                    className="form-input"
                    step="0.01"
                    min="0"
                    max="4"
                    value={editForm.gpa || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, gpa: Number(e.target.value) || undefined }))}
                  />
                </div>
                <div className="form-group form-grid-full">
                  <label className="form-label">Admin Notes</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.admin_notes || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, admin_notes: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Application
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