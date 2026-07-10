import { useState, useEffect } from 'react'
import DataTable from '../components/DataTable'
import { get_users, create_user, update_user, delete_user } from '../api-client'
import { USER_ROLE_OPTIONS, USER_STATUS_OPTIONS } from '../types'
import type { UserResponse, UserRequest, UserListParams } from '../types'
import type { Column } from '../components/DataTable'

export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<UserListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null)
  const [form, setForm] = useState<UserRequest>({
    name: '',
    email: '',
    password: '',
    role: 'developer',
    status: 'active'
  })
  const [toast, setToast] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setActionLoading('submit')

    try {
      if (editingUser) {
        await update_user(editingUser.id, form)
        setToast('User updated successfully')
        setUsers(users.map(u => u.id === editingUser.id ? { ...editingUser, ...form } : u))
      } else {
        const newUser = await create_user(form)
        setToast('User created successfully')
        setUsers([...users, newUser])
      }
      setShowModal(false)
      setEditingUser(null)
      setForm({ name: '', email: '', password: '', role: 'developer', status: 'active' })
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const handleEdit = (user: UserResponse) => {
    setEditingUser(user)
    setForm({
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status
    })
    setShowModal(true)
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return
    
    setActionLoading(id)
    try {
      await delete_user(id)
      setUsers(users.filter(u => u.id !== id))
      setToast('User deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const handleStatusToggle = async (user: UserResponse) => {
    const newStatus = user.status === 'active' ? 'inactive' : 'active'
    setActionLoading(user.id)
    
    try {
      await update_user(user.id, { ...user, status: newStatus })
      setUsers(users.map(u => u.id === user.id ? { ...u, status: newStatus } : u))
      setToast('User status updated')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const columns: Column<UserResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    {
      key: 'role',
      header: 'Role',
      render: (role: UserResponse[keyof UserResponse]) => (
        <span className={`badge badge-${String(role).replace('_', '-')}`}>
          {String(role).replace('_', ' ')}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (status: UserResponse[keyof UserResponse], user: UserResponse) => (
        <button
          className={`badge badge-${status} action-btn`}
          onClick={() => handleStatusToggle(user)}
          disabled={actionLoading === user.id}
        >
          {actionLoading === user.id ? 'Updating...' : String(status)}
        </button>
      )
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (date: UserResponse[keyof UserResponse]) => new Date(String(date)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_: UserResponse[keyof UserResponse], user: UserResponse) => (
        <div className="actions">
          <button
            className="action-btn"
            onClick={() => handleEdit(user)}
            disabled={actionLoading === user.id}
          >
            ✏️
          </button>
          <button
            className="action-btn"
            onClick={() => handleDelete(user.id)}
            disabled={actionLoading === user.id}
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
        <h1 className="page-title">Users</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          + Add User
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search users..."
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select
            className="filter-input"
            value={filters.role || ''}
            onChange={(e) => setFilters({ ...filters, role: e.target.value as any })}
          >
            <option value="">All Roles</option>
            {USER_ROLE_OPTIONS.map(role => (
              <option key={role} value={role}>{role.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-input"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
          >
            <option value="">All Statuses</option>
            {USER_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable data={users} columns={columns} loading={loading} error={error} />

      {showModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">{editingUser ? 'Edit User' : 'Create User'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className="form-input"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
              {!editingUser && (
                <div className="form-group">
                  <label className="form-label">Password *</label>
                  <input
                    type="password"
                    className="form-input"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    required
                  />
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Role *</label>
                <select
                  className="form-input"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value as any })}
                  required
                >
                  {USER_ROLE_OPTIONS.map(role => (
                    <option key={role} value={role}>{role.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status *</label>
                <select
                  className="form-input"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                  required
                >
                  {USER_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={actionLoading === 'submit'}>
                  {actionLoading === 'submit' ? 'Saving...' : (editingUser ? 'Update' : 'Create')}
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