import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { User, UserCreate, UserUpdate, UserListParams, Department, ROLE_OPTIONS, USER_STATUS_OPTIONS, Role, UserStatus } from '../types'
import { get_users, create_user, update_user, get_departments } from '../api-client'

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<UserListParams>({})
  const [createForm, setCreateForm] = useState<UserCreate>({
    email: '',
    first_name: '',
    last_name: '',
    role: 'teacher'
  })
  const [editForm, setEditForm] = useState<UserUpdate>({})
  const [pagination, setPagination] = useState({
    page: 1,
    page_size: 20,
    total: 0,
    total_pages: 0
  })

  useEffect(() => {
    loadData()
    loadDepartments()
  }, [filters])

  const loadData = async () => {
    try {
      setLoading(true)
      const response = await get_users(filters)
      setUsers(response.data)
      setPagination({
        page: response.page,
        page_size: response.page_size,
        total: response.total,
        total_pages: response.total_pages
      })
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadDepartments = async () => {
    try {
      const data = await get_departments()
      setDepartments(data)
    } catch (error) {
      console.error('Failed to load departments:', error)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await create_user(createForm)
      setShowCreateModal(false)
      setCreateForm({ email: '', first_name: '', last_name: '', role: 'teacher' })
      loadData()
      setToast('User created successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingUser) return
    try {
      await update_user(editingUser.id, editForm)
      setShowEditModal(false)
      setEditingUser(null)
      setEditForm({})
      loadData()
      setToast('User updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleStatusToggle = async (user: User) => {
    try {
      const newStatus: UserStatus = user.status === 'active' ? 'inactive' : 'active'
      await update_user(user.id, { status: newStatus })
      loadData()
      setToast(`User status updated to ${newStatus}`)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const openEditModal = (user: User) => {
    setEditingUser(user)
    setEditForm({
      first_name: user.first_name,
      last_name: user.last_name,
      employee_id: user.employee_id || undefined,
      phone: user.phone || undefined,
      role: user.role,
      department_id: user.department_id || undefined,
      status: user.status,
      hire_date: user.hire_date || undefined
    })
    setShowEditModal(true)
  }

  const getRoleBadge = (role: Role) => {
    return <span className={`badge badge-${role.replace('_', '-')}`}>{role.replace('_', ' ')}</span>
  }

  const getStatusBadge = (status: UserStatus) => {
    return <span className={`badge badge-${status}`}>{status}</span>
  }

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()
  }

  const columns: Column<User>[] = [
    { key: 'employee_id', header: 'ID' },
    {
      key: 'full_name',
      header: 'Name',
      render: (_, user) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div className="avatar">
            {getInitials(user.first_name, user.last_name)}
          </div>
          {user.full_name || `${user.first_name} ${user.last_name}`}
        </div>
      )
    },
    { key: 'email', header: 'Email' },
    {
      key: 'role',
      header: 'Role',
      render: (value) => getRoleBadge(value as Role)
    },
    { key: 'department_name', header: 'Department' },
    {
      key: 'status',
      header: 'Status',
      render: (value, user) => (
        <button 
          className={`btn btn-sm badge-${value}`}
          onClick={() => handleStatusToggle(user)}
          style={{ border: 'none' }}
        >
          {String(value)}
        </button>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, user) => (
        <div className="actions">
          <button 
            className="btn btn-sm btn-secondary"
            onClick={() => openEditModal(user)}
          >
            Edit
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <p className="page-subtitle">Manage system users and their roles</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select 
            className="form-select"
            value={filters.role || ''}
            onChange={(e) => setFilters({ ...filters, role: e.target.value as Role || undefined })}
          >
            <option value="">All Roles</option>
            {ROLE_OPTIONS.map(role => (
              <option key={role} value={role}>{role.replace('_', ' ')}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Department</label>
          <select 
            className="form-select"
            value={filters.department_id || ''}
            onChange={(e) => setFilters({ ...filters, department_id: e.target.value || undefined })}
          >
            <option value="">All Departments</option>
            {departments.map(dept => (
              <option key={dept.id} value={dept.id}>{dept.name}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select 
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as UserStatus || undefined })}
          >
            <option value="">All Status</option>
            {USER_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>

        <button className="btn btn-secondary" onClick={loadData}>
          Refresh
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">All Users</h2>
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + Add User
          </button>
        </div>
        <div className="card-body">
          <DataTable 
            data={users}
            columns={columns}
            loading={loading}
            emptyMessage="No users found"
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Add User</h3>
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
                  <label className="form-label required">First Name</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={createForm.first_name}
                    onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })}
                    required
                    maxLength={50}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={createForm.last_name}
                    onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })}
                    required
                    maxLength={50}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label required">Email</label>
                  <input 
                    type="email"
                    className="form-input"
                    value={createForm.email}
                    onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                    required
                    maxLength={255}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Employee ID</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={createForm.employee_id || ''}
                    onChange={(e) => setCreateForm({ ...createForm, employee_id: e.target.value })}
                    maxLength={20}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input 
                    type="tel"
                    className="form-input"
                    value={createForm.phone || ''}
                    onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                    maxLength={20}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label required">Role</label>
                  <select 
                    className="form-select"
                    value={createForm.role}
                    onChange={(e) => setCreateForm({ ...createForm, role: e.target.value as Role })}
                    required
                  >
                    {ROLE_OPTIONS.map(role => (
                      <option key={role} value={role}>{role.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Department</label>
                  <select 
                    className="form-select"
                    value={createForm.department_id || ''}
                    onChange={(e) => setCreateForm({ ...createForm, department_id: e.target.value || undefined })}
                  >
                    <option value="">Select Department</option>
                    {departments.map(dept => (
                      <option key={dept.id} value={dept.id}>{dept.name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Hire Date</label>
                  <input 
                    type="date"
                    className="form-input"
                    value={createForm.hire_date || ''}
                    onChange={(e) => setCreateForm({ ...createForm, hire_date: e.target.value || undefined })}
                  />
                </div>
              </div>
              <div style={{ padding: '1.5rem', borderTop: '1px solid var(--gray-200)', display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <button 
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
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
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit User</h3>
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
                  <label className="form-label">First Name</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={editForm.first_name || ''}
                    onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                    maxLength={50}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={editForm.last_name || ''}
                    onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
                    maxLength={50}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Employee ID</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={editForm.employee_id || ''}
                    onChange={(e) => setEditForm({ ...editForm, employee_id: e.target.value })}
                    maxLength={20}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input 
                    type="tel"
                    className="form-input"
                    value={editForm.phone || ''}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    maxLength={20}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Role</label>
                  <select 
                    className="form-select"
                    value={editForm.role || ''}
                    onChange={(e) => setEditForm({ ...editForm, role: e.target.value as Role })}
                  >
                    {ROLE_OPTIONS.map(role => (
                      <option key={role} value={role}>{role.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Department</label>
                  <select 
                    className="form-select"
                    value={editForm.department_id || ''}
                    onChange={(e) => setEditForm({ ...editForm, department_id: e.target.value || undefined })}
                  >
                    <option value="">Select Department</option>
                    {departments.map(dept => (
                      <option key={dept.id} value={dept.id}>{dept.name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select 
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as UserStatus })}
                  >
                    {USER_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Hire Date</label>
                  <input 
                    type="date"
                    className="form-input"
                    value={editForm.hire_date || ''}
                    onChange={(e) => setEditForm({ ...editForm, hire_date: e.target.value || undefined })}
                  />
                </div>
              </div>
              <div style={{ padding: '1.5rem', borderTop: '1px solid var(--gray-200)', display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <button 
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowEditModal(false)}
                >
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
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`}>
          {toast}
          <button 
            style={{ marginLeft: '1rem', background: 'none', border: 'none', fontSize: '1.2rem' }}
            onClick={() => setToast(null)}
          >
            ×
          </button>
        </div>
      )}
    </div>
  )
}