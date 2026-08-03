import { useState, useEffect } from 'react'
import { get_users, create_user, update_user, delete_user } from '../api-client'
import { ROLE_OPTIONS } from '../types'
import DataTable from '../components/DataTable'
import type { UserResponse, UserListParams, CreateUserRequest, UpdateUserRequest, Role } from '../types'

export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<UserListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null)
  const [createForm, setCreateForm] = useState<CreateUserRequest>({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    role: 'student'
  })
  const [editForm, setEditForm] = useState<UpdateUserRequest | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)

  const loadData = async (searchFilters: UserListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_users(searchFilters)
      setUsers(response.items)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  const handleFilterChange = (key: keyof UserListParams, value: string | boolean) => {
    const newFilters = { ...filters }
    if (value === '' || value === 'all') {
      delete newFilters[key]
    } else {
      newFilters[key] = value as any
    }
    
    if (key === 'search') {
      if (debounce) clearTimeout(debounce)
      setDebounce(setTimeout(() => setFilters(newFilters), 300))
    } else {
      setFilters(newFilters)
    }
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newUser = await create_user(createForm)
      setUsers(prev => [newUser, ...prev])
      setShowCreateModal(false)
      setCreateForm({ first_name: '', last_name: '', email: '', password: '', role: 'student' })
      setToast('User created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditClick = (user: UserResponse) => {
    setEditingUser(user)
    setEditForm({
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      role: user.role,
      is_active: user.is_active
    })
    setShowEditModal(true)
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingUser || !editForm) return
    
    try {
      const updated = await update_user(editingUser.id, editForm)
      setUsers(prev => prev.map(u => u.id === editingUser.id ? updated : u))
      setShowEditModal(false)
      setEditingUser(null)
      setEditForm(null)
      setToast('User updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (user: UserResponse) => {
    if (!window.confirm(`Are you sure you want to delete ${user.first_name} ${user.last_name}?`)) {
      return
    }
    
    try {
      await delete_user(user.id)
      setUsers(prev => prev.filter(u => u.id !== user.id))
      setToast('User deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleToggleActive = async (user: UserResponse) => {
    try {
      const updated = await update_user(user.id, { is_active: !user.is_active })
      setUsers(prev => prev.map(u => u.id === user.id ? updated : u))
      setToast(`User ${updated.is_active ? 'activated' : 'deactivated'}`)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const columns = [
    {
      key: 'first_name' as keyof UserResponse,
      header: 'Name',
      render: (_: any, row: UserResponse) => `${row.first_name} ${row.last_name}`
    },
    { key: 'email' as keyof UserResponse, header: 'Email' },
    {
      key: 'role' as keyof UserResponse,
      header: 'Role',
      render: (value: any) => (
        <span className={`role-badge role-${value}`}>{value}</span>
      )
    },
    {
      key: 'is_active' as keyof UserResponse,
      header: 'Active Status',
      render: (value: any, row: UserResponse) => (
        <button
          onClick={(e) => {
            e.stopPropagation()
            handleToggleActive(row)
          }}
          style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
        >
          <span className={`active-dot ${value ? 'active' : 'inactive'}`} />
          {value ? 'Active' : 'Inactive'}
        </button>
      )
    },
    {
      key: 'created_at' as keyof UserResponse,
      header: 'Created Date',
      render: (value: any) => new Date(value).toLocaleDateString()
    },
    {
      key: 'id' as keyof UserResponse,
      header: 'Actions',
      render: (_: any, row: UserResponse) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={(e) => {
              e.stopPropagation()
              handleEditClick(row)
            }}
            className="btn btn-secondary"
            style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
          >
            Edit
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation()
              handleDelete(row)
            }}
            className="btn btn-danger"
            style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
          >
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div className="page">
      {toast && (
        <div className={`toast ${toast.includes('successfully') || toast.includes('activated') || toast.includes('deactivated') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
      
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <p className="page-subtitle">Manage user accounts</p>
      </div>
      
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search by name or email..."
            onChange={(e) => handleFilterChange('search', e.target.value)}
            style={{ width: '300px' }}
          />
        </div>
        
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select
            className="select"
            value={filters.role || 'all'}
            onChange={(e) => handleFilterChange('role', e.target.value)}
          >
            <option value="all">All Roles</option>
            {ROLE_OPTIONS.map(role => (
              <option key={role} value={role}>{role}</option>
            ))}
          </select>
        </div>
        
        <div className="checkbox">
          <input
            type="checkbox"
            checked={filters.is_active === true}
            onChange={(e) => handleFilterChange('is_active', e.target.checked)}
          />
          <label>Active users only</label>
        </div>
        
        <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
          + Add User
        </button>
      </div>
      
      {loading ? (
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <span className="loading-spinner" />
        </div>
      ) : (
        <DataTable data={users} columns={columns} />
      )}

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Create User</h2>
              <button onClick={() => setShowCreateModal(false)} className="modal-close">&times;</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form">
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group">
                      <label className="form-label">First Name <span className="form-required">*</span></label>
                      <input
                        type="text"
                        className="input"
                        value={createForm.first_name}
                        onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Last Name <span className="form-required">*</span></label>
                      <input
                        type="text"
                        className="input"
                        value={createForm.last_name}
                        onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email <span className="form-required">*</span></label>
                    <input
                      type="email"
                      className="input"
                      value={createForm.email}
                      onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Password <span className="form-required">*</span></label>
                    <input
                      type="password"
                      className="input"
                      value={createForm.password}
                      onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                      minLength={6}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Role <span className="form-required">*</span></label>
                    <select
                      className="select"
                      value={createForm.role}
                      onChange={(e) => setCreateForm({ ...createForm, role: e.target.value as Role })}
                      required
                    >
                      {ROLE_OPTIONS.map(role => (
                        <option key={role} value={role}>{role}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary">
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

      {showEditModal && editForm && editingUser && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit User</h2>
              <button onClick={() => setShowEditModal(false)} className="modal-close">&times;</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form">
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group">
                      <label className="form-label">First Name <span className="form-required">*</span></label>
                      <input
                        type="text"
                        className="input"
                        value={editForm.first_name || ''}
                        onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Last Name <span className="form-required">*</span></label>
                      <input
                        type="text"
                        className="input"
                        value={editForm.last_name || ''}
                        onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email <span className="form-required">*</span></label>
                    <input
                      type="email"
                      className="input"
                      value={editForm.email || ''}
                      onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Role <span className="form-required">*</span></label>
                    <select
                      className="select"
                      value={editForm.role || ''}
                      onChange={(e) => setEditForm({ ...editForm, role: e.target.value as Role })}
                      required
                    >
                      {ROLE_OPTIONS.map(role => (
                        <option key={role} value={role}>{role}</option>
                      ))}
                    </select>
                  </div>
                  <div className="checkbox">
                    <input
                      type="checkbox"
                      checked={editForm.is_active || false}
                      onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })}
                    />
                    <label>Active</label>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowEditModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}