import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_authors, create_author, update_author, delete_author } from '../api-client'
import type { AuthorResponse, AuthorListParams, CreateAuthorRequest, UpdateAuthorRequest } from '../types'

function AuthorsPage() {
  const [authors, setAuthors] = useState<AuthorResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<AuthorListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingAuthor, setEditingAuthor] = useState<AuthorResponse | null>(null)
  const [createForm, setCreateForm] = useState<CreateAuthorRequest>({
    name: '',
    email: '',
    nationality: '',
    biography: '',
    birth_date: '',
    is_active: true
  })
  const [editForm, setEditForm] = useState<UpdateAuthorRequest>({})
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()

  const loadAuthors = async () => {
    try {
      setLoading(true)
      const response = await get_authors(filters)
      setAuthors(response.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAuthors()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const newAuthor = await create_author(createForm)
      setAuthors(prev => [newAuthor, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        name: '',
        email: '',
        nationality: '',
        biography: '',
        birth_date: '',
        is_active: true
      })
      setToast('Author created successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingAuthor) return
    
    setSubmitting(true)
    try {
      const updatedAuthor = await update_author(editingAuthor.id, editForm)
      setAuthors(prev => prev.map(a => a.id === updatedAuthor.id ? updatedAuthor : a))
      setShowEditModal(false)
      setEditingAuthor(null)
      setEditForm({})
      setToast('Author updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (author: AuthorResponse) => {
    if (!window.confirm(`Delete author "${author.name}"?`)) return
    
    try {
      await delete_author(author.id)
      setAuthors(prev => prev.filter(a => a.id !== author.id))
      setToast('Author deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (author: AuthorResponse) => {
    setEditingAuthor(author)
    setEditForm({
      name: author.name,
      email: author.email,
      nationality: author.nationality,
      biography: author.biography,
      birth_date: author.birth_date,
      is_active: author.is_active
    })
    setShowEditModal(true)
  }

  const columns: Column<AuthorResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'nationality', header: 'Nationality' },
    { 
      key: 'birth_date', 
      header: 'Birth Date',
      render: (value) => value ? new Date(value as string).toLocaleDateString() : '-'
    },
    {
      key: 'is_active',
      header: 'Status',
      render: (value) => (
        <span className={`badge ${value ? 'badge-success' : 'badge-danger'}`}>
          {value ? 'Active' : 'Inactive'}
        </span>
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
        <div className="actions">
          <button
            className="btn btn-sm btn-outline"
            onClick={() => navigate(`/authors/${row.id}`)}
          >
            View Details
          </button>
          <button
            className="action-btn"
            onClick={() => openEditModal(row)}
            title="Edit"
          >
            ✏️
          </button>
          <button
            className="action-btn danger"
            onClick={() => handleDelete(row)}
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
        <h1 className="page-title">Authors</h1>
        <button
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Add Author
        </button>
      </div>

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search by name..."
            value={filters.search || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
          />
        </div>
        
        <div className="form-group">
          <label className="form-label">Nationality</label>
          <input
            type="text"
            className="form-input"
            placeholder="Filter by nationality..."
            value={filters.nationality || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, nationality: e.target.value }))}
          />
        </div>
        
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-input"
            value={filters.is_active === undefined ? '' : String(filters.is_active)}
            onChange={(e) => setFilters(prev => ({ 
              ...prev, 
              is_active: e.target.value === '' ? undefined : e.target.value === 'true'
            }))}
          >
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
        
        <button
          className="btn btn-outline"
          onClick={() => loadAuthors()}
          title="Refresh"
        >
          🔄
        </button>
      </div>

      <DataTable
        data={authors}
        columns={columns}
        loading={loading}
        emptyMessage="No authors found"
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Create Author</h3>
              <button
                className="modal-close"
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.name}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email *</label>
                    <input
                      type="email"
                      className="form-input"
                      value={createForm.email}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                      required
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Nationality *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.nationality}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, nationality: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Birth Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={createForm.birth_date || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, birth_date: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Biography</label>
                  <textarea
                    className="form-input"
                    rows={3}
                    value={createForm.biography || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, biography: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label>
                    <input
                      type="checkbox"
                      checked={createForm.is_active}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, is_active: e.target.checked }))}
                    />
                    {' '}Active
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingAuthor && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Author</h3>
              <button
                className="modal-close"
                onClick={() => setShowEditModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.name || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="form-input"
                      value={editForm.email || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, email: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Nationality</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.nationality || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, nationality: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Birth Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={editForm.birth_date || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, birth_date: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Biography</label>
                  <textarea
                    className="form-input"
                    rows={3}
                    value={editForm.biography || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, biography: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label>
                    <input
                      type="checkbox"
                      checked={editForm.is_active ?? false}
                      onChange={(e) => setEditForm(prev => ({ ...prev, is_active: e.target.checked }))}
                    />
                    {' '}Active
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}

export default AuthorsPage