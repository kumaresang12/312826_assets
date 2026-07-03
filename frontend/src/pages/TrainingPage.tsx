import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_training_modules, create_training_module, update_training_module, delete_training_module } from '../api-client'
import type { TrainingModuleResponse, TrainingModuleListParams, CreateTrainingModuleRequest, UpdateTrainingModuleRequest, TrainingRole, TrainingStatus } from '../types'
import { TRAINING_ROLE_OPTIONS, TRAINING_STATUS_OPTIONS } from '../types'

export default function TrainingPage() {
  const [modules, setModules] = useState<TrainingModuleResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<TrainingModuleListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingModule, setEditingModule] = useState<TrainingModuleResponse | null>(null)
  const [createForm, setCreateForm] = useState<CreateTrainingModuleRequest>({
    title: '',
    description: '',
    role: 'technical',
    duration_minutes: 30,
    content_url: ''
  })
  const [editForm, setEditForm] = useState<UpdateTrainingModuleRequest | null>(null)

  useEffect(() => {
    loadModules()
  }, [filters])

  const loadModules = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await get_training_modules(filters)
      setModules(response.modules)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newModule = await create_training_module(createForm)
      setModules([...modules, newModule])
      setShowCreateModal(false)
      setCreateForm({
        title: '',
        description: '',
        role: 'technical',
        duration_minutes: 30,
        content_url: ''
      })
      setToast('Training module created successfully')
      setTimeout(() => setToast(null), 3000)
    } catch (e) {
      setToast((e as Error).message)
      setTimeout(() => setToast(null), 3000)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingModule || !editForm) return
    try {
      const updatedModule = await update_training_module(editingModule.id, editForm)
      setModules(modules.map(mod => 
        mod.id === editingModule.id ? updatedModule : mod
      ))
      setShowEditModal(false)
      setEditingModule(null)
      setEditForm(null)
      setToast('Training module updated successfully')
      setTimeout(() => setToast(null), 3000)
    } catch (e) {
      setToast((e as Error).message)
      setTimeout(() => setToast(null), 3000)
    }
  }

  const handleDelete = async (module: TrainingModuleResponse) => {
    if (!window.confirm(`Delete training module "${module.title}"?`)) return
    try {
      await delete_training_module(module.id)
      setModules(modules.filter(mod => mod.id !== module.id))
      setToast('Training module deleted successfully')
      setTimeout(() => setToast(null), 3000)
    } catch (e) {
      setToast((e as Error).message)
      setTimeout(() => setToast(null), 3000)
    }
  }

  const handleStatusChange = async (module: TrainingModuleResponse, newStatus: string) => {
    try {
      const updatedModule = await update_training_module(module.id, {
        ...module,
        status: newStatus as TrainingStatus
      })
      setModules(modules.map(mod => 
        mod.id === module.id ? updatedModule : mod
      ))
      setToast('Status updated successfully')
      setTimeout(() => setToast(null), 3000)
    } catch (e) {
      setToast((e as Error).message)
      setTimeout(() => setToast(null), 3000)
    }
  }

  const openEditModal = (module: TrainingModuleResponse) => {
    setEditingModule(module)
    setEditForm({
      title: module.title,
      description: module.description,
      role: module.role,
      duration_minutes: module.duration_minutes,
      content_url: module.content_url,
      status: module.status
    })
    setShowEditModal(true)
  }

  const getStatusBadge = (status: string, module: TrainingModuleResponse) => (
    <select
      className={`badge badge-${status}`}
      value={status}
      onChange={(e) => handleStatusChange(module, e.target.value)}
      style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}
    >
      {TRAINING_STATUS_OPTIONS.map(opt => (
        <option key={opt} value={opt}>{opt}</option>
      ))}
    </select>
  )

  const getRoleBadge = (role: string) => (
    <span className={`badge badge-${role}`}>{role}</span>
  )

  const columns: Column<TrainingModuleResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'role', header: 'Role', render: (value) => getRoleBadge(String(value)) },
    { key: 'duration_minutes', header: 'Duration (min)' },
    { key: 'status', header: 'Status', render: (value, row) => getStatusBadge(String(value), row) },
    { key: 'completion_count', header: 'Completions' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button 
            className="btn btn-secondary btn-sm"
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
          <button 
            className="btn btn-danger btn-sm"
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
        <h1 className="page-title">Training Modules</h1>
        <p className="page-subtitle">Manage training content and module status</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select 
            className="filter-input"
            value={filters.role || ''}
            onChange={(e) => setFilters({ ...filters, role: (e.target.value || undefined) as TrainingRole | undefined })}
          >
            <option value="">All Roles</option>
            {TRAINING_ROLE_OPTIONS.map(role => (
              <option key={role} value={role}>{role}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select 
            className="filter-input"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: (e.target.value || undefined) as TrainingStatus | undefined })}
          >
            <option value="">All Statuses</option>
            {TRAINING_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <button 
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Add Module
        </button>
      </div>

      <div className="card">
        {loading ? (
          <div className="loading-spinner"></div>
        ) : error ? (
          <div className="toast toast-error">Error: {error}</div>
        ) : (
          <DataTable 
            data={modules}
            columns={columns}
            emptyMessage="No training modules found"
          />
        )}
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Add New Training Module</h2>
              <button 
                className="modal-close"
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Title</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.title}
                    onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.description}
                    onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Role</label>
                  <select
                    className="form-input"
                    value={createForm.role}
                    onChange={(e) => setCreateForm({ ...createForm, role: e.target.value as TrainingRole })}
                    required
                  >
                    {TRAINING_ROLE_OPTIONS.map(role => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Duration (minutes)</label>
                  <input
                    type="number"
                    className="form-input"
                    min="15"
                    max="60"
                    value={createForm.duration_minutes}
                    onChange={(e) => setCreateForm({ ...createForm, duration_minutes: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Content URL</label>
                  <input
                    type="url"
                    className="form-input"
                    value={createForm.content_url}
                    onChange={(e) => setCreateForm({ ...createForm, content_url: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Module
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Training Module</h2>
              <button 
                className="modal-close"
                onClick={() => setShowEditModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Title</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.title}
                    onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.description}
                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Role</label>
                  <select
                    className="form-input"
                    value={editForm.role}
                    onChange={(e) => setEditForm({ ...editForm, role: e.target.value as TrainingRole })}
                    required
                  >
                    {TRAINING_ROLE_OPTIONS.map(role => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Duration (minutes)</label>
                  <input
                    type="number"
                    className="form-input"
                    min="15"
                    max="60"
                    value={editForm.duration_minutes}
                    onChange={(e) => setEditForm({ ...editForm, duration_minutes: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Content URL</label>
                  <input
                    type="url"
                    className="form-input"
                    value={editForm.content_url}
                    onChange={(e) => setEditForm({ ...editForm, content_url: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Status</label>
                  <select
                    className="form-input"
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as TrainingStatus })}
                    required
                  >
                    {TRAINING_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Module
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