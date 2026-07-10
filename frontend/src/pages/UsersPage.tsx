import { useState, useEffect } from 'react'
import { get_users, create_user, update_user, delete_user } from '../api-client'
import type { UserResponse, UserCreateRequest, UserUpdateRequest, UserListParams } from '../types'
import { USER_ROLE_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<UserListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null)
  const [createForm, setCreateForm] = useState<UserCreateRequest>({ email: '', first_name: '', last_name: '', role: 'developer', is_active: true })
  const [editForm, setEditForm] = useState<UserUpdateRequest>({})
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const loadUsers = async (params: UserListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_users(params)
      setUsers(response.data)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadUsers(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!createForm.email || !createForm.first_name || !createForm.last_name || !createForm.role) return

    setSubmitting(true)
    try {
      const newUser = await create_user(createForm)
      setUsers(prev => [newUser, ...prev])
      setShowCreateModal(false)
      setCreateForm({ email: '', first_name: '', last_name: '', role: 'developer', is_active: true })
      setToast('User created successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingUser) return

    setSubmitting(true)
    try {
      const updatedUser = await update_user(editingUser.id, editForm)
      setUsers(prev => prev.map(u => u.id === updatedUser.id ? updatedUser : u))
      setShowEditModal(false)
      setEditingUser(null)
      setEditForm({})
      setToast('User updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return

    try {
      await delete_user(id)
      setUsers(prev => prev.filter(u => u.id !== id))
      setToast('User deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const toggleActiveStatus = async (user: UserResponse) => {
    try {
      const updatedUser = await update_user(user.id, { is_active: !user.is_active })
      setUsers(prev => prev.map(u => u.id === updatedUser.id ? updatedUser : u))
      setToast(`User ${updatedUser.is_active ? 'activated' : 'deactivated'} successfully`)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (user: UserResponse) => {
    setEditingUser(user)
    setEditForm({
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role,
      is_active: user.is_active
    })
    setShowEditModal(true)
  }

  const columns: Column<UserResponse>[] = [
    {
      key: 'first_name',
      header: 'First Name'
    },
    {
      key: 'last_name',
      header: 'Last Name'
    },
    {
      key: 'email',
      header: 'Email'
    },
    {
      key: 'role',
      header: 'Role',
      render: (value) => (
        <span className="status-pill">
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    {
      key: 'is_active',
      header: 'Status',
      render: (_, user) => (
        <button
          onClick={() => toggleActiveStatus(user)}
          className="flex items-center gap-1 btn btn-sm btn-secondary"
        >
          <span className={`status-dot ${user.is_active ? 'active' : 'inactive'}`}></span>
          {user.is_active ? 'Active' : 'Inactive'}
        </button>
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
      render: (_, user) => (
        <div className="actions">
          <button
            onClick={() => openEditModal(user)}
            className="btn btn-sm btn-secondary"
          >
            Edit
          </button>
          <button
            onClick={() => handleDelete(user.id)}
            className="btn btn-sm btn-danger"
          >
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <p className="page-subtitle">Manage team members and their roles</p>
      </div>

      <div className="page-body">
        <div className="card">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                className="input"
                placeholder="Search users..."
                value={filters.search || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
              />
            </div>

            <div className="filter-group">
              <label className="filter-label">Role</label>
              <select
                className="select"
                value={filters.role || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, role: e.target.value as any || undefined }))}
              >
                <option value="">All Roles</option>
                {USER_ROLE_OPTIONS.map(role => (
                  <option key={role} value={role}>{role.replace('_', ' ')}</option>
                ))}
              </select>
            </div>

            <div style={{ marginLeft: 'auto' }}>
              <button
                onClick={() => setShowCreateModal(true)}
                className="btn btn-primary"
              >
                + Add User
              </button>
            </div>
          </div>

          <DataTable
            data={users}
            columns={columns}
            loading={loading}
            error={error}
            emptyMessage="No users found"
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Create User</h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="modal-close"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.first_name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, first_name: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.last_name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, last_name: e.target.value }))}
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

                <div className="form-group">
                  <label className="form-label">Role *</label>
                  <select
                    className="form-select"
                    value={createForm.role}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, role: e.target.value as any }))}
                    required
                  >
                    {USER_ROLE_OPTIONS.map(role => (
                      <option key={role} value={role}>{role.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    <input
                      type="checkbox"
                      checked={createForm.is_active}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, is_active: e.target.checked }))}
                      style={{ marginRight: '0.5rem' }}
                    />
                    Active
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Creating...' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingUser && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit User</h2>
              <button
                onClick={() => setShowEditModal(false)}
                className="modal-close"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.first_name || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, first_name: e.target.value || undefined }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.last_name || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, last_name: e.target.value || undefined }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Role</label>
                  <select
                    className="form-select"
                    value={editForm.role || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, role: e.target.value as any || undefined }))}
                  >
                    {USER_ROLE_OPTIONS.map(role => (
                      <option key={role} value={role}>{role.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    <input
                      type="checkbox"
                      checked={editForm.is_active ?? true}
                      onChange={(e) => setEditForm(prev => ({ ...prev, is_active: e.target.checked }))}
                      style={{ marginRight: '0.5rem' }}
                    />
                    Active
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Updating...' : 'Update User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </>
  )
}