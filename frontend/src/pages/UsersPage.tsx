import { useState, useEffect } from 'react'
import { get_users, create_user, update_user, delete_user } from '../api-client'
import type { UserResponse, UserRequest, UserListParams } from '../types'
import { ROLE_OPTIONS, STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<UserListParams>({})

  const [createForm, setCreateForm] = useState<UserRequest>({
    email: '',
    first_name: '',
    last_name: '',
    role: 'user',
    status: 'active',
    phone: '',
    department: ''
  })

  const [editForm, setEditForm] = useState<UserRequest>({
    email: '',
    first_name: '',
    last_name: '',
    role: 'user',
    status: 'active',
    phone: '',
    department: ''
  })

  useEffect(() => {
    loadUsers()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadUsers = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await get_users(filters)
      setUsers(data.users)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newUser = await create_user({
        ...createForm,
        phone: createForm.phone || null,
        department: createForm.department || null
      })
      setUsers([...users, newUser])
      setShowCreateModal(false)
      setCreateForm({
        email: '',
        first_name: '',
        last_name: '',
        role: 'user',
        status: 'active',
        phone: '',
        department: ''
      })
      setToast('User created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditUser = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingUser) return
    try {
      const updatedUser = await update_user(editingUser.id, {
        ...editForm,
        phone: editForm.phone || null,
        department: editForm.department || null
      })
      setUsers(users.map(u => u.id === updatedUser.id ? updatedUser : u))
      setShowEditModal(false)
      setEditingUser(null)
      setToast('User updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDeleteUser = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return
    try {
      await delete_user(id)
      setUsers(users.filter(u => u.id !== id))
      setToast('User deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (user: UserResponse) => {
    setEditingUser(user)
    setEditForm({
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role,
      status: user.status,
      phone: user.phone || '',
      department: user.department || ''
    })
    setShowEditModal(true)
  }

  const columns: Column<UserResponse>[] = [
    {
      key: 'first_name',
      header: 'Avatar',
      render: (_, user) => (
        <div className="avatar">
          {user.first_name[0]}{user.last_name[0]}
        </div>
      )
    },
    {
      key: 'first_name',
      header: 'Name',
      render: (_, user) => `${user.first_name} ${user.last_name}`
    },
    { key: 'email', header: 'Email' },
    {
      key: 'role',
      header: 'Role',
      render: (value) => (
        <span className={`badge badge-${value}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'department', header: 'Department' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`badge badge-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'last_login',
      header: 'Last Login',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : 'Never'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, user) => (
        <div className="actions">
          <button
            className="btn btn-secondary btn-small"
            onClick={() => openEditModal(user)}
          >
            Edit
          </button>
          <button
            className="btn btn-secondary btn-small"
            onClick={() => handleDeleteUser(user.id)}
          >
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">User Management</h2>
          <button
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + Add User
          </button>
        </div>

        <div className="filters">
          <div className="filter-group">
            <label className="form-label">Search</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search users..."
              value={filters.search || ''}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            />
          </div>

          <div className="filter-group">
            <label className="form-label">Role</label>
            <select
              className="form-select"
              value={filters.role || ''}
              onChange={(e) => setFilters({ ...filters, role: e.target.value as any })}
            >
              <option value="">All Roles</option>
              {ROLE_OPTIONS.map(role => (
                <option key={role} value={role}>{role}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={filters.status || ''}
              onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
            >
              <option value="">All Statuses</option>
              {STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="loading">Loading users...</div>
        ) : error ? (
          <p style={{ color: 'var(--error)' }}>{error}</p>
        ) : (
          <DataTable data={users} columns={columns} />
        )}
      </div>

      {showCreateModal && (
        <div className="modal" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create New User</h3>
              <button
                className="modal-close"
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreateUser}>
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={createForm.first_name}
                  onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={createForm.last_name}
                  onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className="form-input"
                  required
                  value={createForm.email}
                  onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Role *</label>
                <select
                  className="form-select"
                  required
                  value={createForm.role}
                  onChange={(e) => setCreateForm({ ...createForm, role: e.target.value as any })}
                >
                  {ROLE_OPTIONS.map(role => (
                    <option key={role} value={role}>{role}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input
                  type="tel"
                  className="form-input"
                  value={createForm.phone || ''}
                  onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Department</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.department || ''}
                  onChange={(e) => setCreateForm({ ...createForm, department: e.target.value })}
                />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingUser && (
        <div className="modal" onClick={() => setShowEditModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit User</h3>
              <button
                className="modal-close"
                onClick={() => setShowEditModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleEditUser}>
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={editForm.first_name}
                  onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={editForm.last_name}
                  onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className="form-input"
                  required
                  disabled
                  value={editForm.email}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Role *</label>
                <select
                  className="form-select"
                  required
                  value={editForm.role}
                  onChange={(e) => setEditForm({ ...editForm, role: e.target.value as any })}
                >
                  {ROLE_OPTIONS.map(role => (
                    <option key={role} value={role}>{role}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status *</label>
                <select
                  className="form-select"
                  required
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                >
                  {STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input
                  type="tel"
                  className="form-input"
                  value={editForm.phone || ''}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Department</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.department || ''}
                  onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update User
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
    </>
  )
}