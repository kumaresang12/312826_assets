import { useState, useEffect } from 'react'
import type { UserResponse, UserListParams, CreateUserRequest, UpdateUserRequest, DepartmentResponse } from '../types'
import { get_users, create_user, update_user, delete_user, get_departments } from '../api-client'
import { ROLE_OPTIONS, STATUS_OPTIONS } from '../types'
import DataTable, { type Column } from '../components/DataTable'

export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([])
  const [departments, setDepartments] = useState<DepartmentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<UserListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null)
  const [createForm, setCreateForm] = useState<CreateUserRequest>({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    role: 'student'
  })
  const [editForm, setEditForm] = useState<UpdateUserRequest | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const loadUsers = async (params: UserListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_users(params)
      setUsers(response.data)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadDepartments = async () => {
    try {
      const response = await get_departments()
      setDepartments(response.data)
    } catch (error) {
      console.error('Failed to load departments:', error)
    }
  }

  useEffect(() => {
    loadUsers(filters)
  }, [filters])

  useEffect(() => {
    loadDepartments()
  }, [])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newUser = await create_user(createForm)
      setUsers([...users, newUser])
      setShowCreateModal(false)
      setCreateForm({
        email: '',
        password: '',
        first_name: '',
        last_name: '',
        role: 'student'
      })
      setToast('User created successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingUser || !editForm) return
    try {
      const updatedUser = await update_user(editingUser.id, editForm)
      setUsers(users.map(u => u.id === updatedUser.id ? updatedUser : u))
      setShowEditModal(false)
      setEditingUser(null)
      setEditForm(null)
      setToast('User updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleDelete = async (user: UserResponse) => {
    if (!window.confirm(`Delete user ${user.first_name} ${user.last_name}?`)) return
    try {
      await delete_user(user.id)
      setUsers(users.filter(u => u.id !== user.id))
      setToast('User deleted successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEdit = (user: UserResponse) => {
    setEditingUser(user)
    setEditForm({
      first_name: user.first_name,
      last_name: user.last_name,
      phone: user.phone || '',
      enrollment_id: user.enrollment_id || '',
      department_id: user.department_id || '',
      role: user.role,
      status: user.status
    })
    setShowEditModal(true)
  }

  const getRoleBadgeClass = (role: string) => {
    switch (role) {
      case 'admin': return 'badge-purple'
      case 'teacher': return 'badge-blue'
      case 'student': return 'badge-teal'
      case 'department_head': return 'badge-orange'
      default: return 'badge-gray'
    }
  }

  const getStatusBadgeClass = (status: string) => {
    return status === 'active' ? 'badge-green' : 'badge-gray'
  }

  const columns: Column<UserResponse>[] = [
    { key: 'email', header: 'Email' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { 
      key: 'role', 
      header: 'Role',
      render: (value) => <span className={`badge ${getRoleBadgeClass(String(value))}`}>{String(value)}</span>
    },
    { 
      key: 'department_id', 
      header: 'Department',
      render: (value) => {
        const dept = departments.find(d => d.id === value)
        return dept ? dept.name : '-'
      }
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => <span className={`badge ${getStatusBadgeClass(String(value))}`}>{String(value)}</span>
    },
    { key: 'enrollment_id', header: 'Enrollment ID', render: (value) => String(value || '-') },
    { key: 'created_at', header: 'Created', render: (value) => new Date(String(value)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-error" onClick={() => handleDelete(row)}>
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
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add User
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Role</label>
          <select 
            className="form-select" 
            value={filters.role || ''} 
            onChange={(e) => setFilters({...filters, role: e.target.value as any || undefined})}
          >
            <option value="">All Roles</option>
            {ROLE_OPTIONS.map(role => (
              <option key={role} value={role}>{role}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Department</label>
          <select 
            className="form-select"
            value={filters.department_id || ''}
            onChange={(e) => setFilters({...filters, department_id: e.target.value || undefined})}
          >
            <option value="">All Departments</option>
            {departments.map(dept => (
              <option key={dept.id} value={dept.id}>{dept.name}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select 
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({...filters, status: e.target.value as any || undefined})}
          >
            <option value="">All Status</option>
            {STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable 
        data={users} 
        columns={columns} 
        loading={loading}
        emptyMessage="No users found"
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Create User</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid form-grid-2">
                  <div className="form-group">
                    <label className="form-label">Email *</label>
                    <input 
                      type="email" 
                      className="form-input"
                      value={createForm.email}
                      onChange={(e) => setCreateForm({...createForm, email: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Password *</label>
                    <input 
                      type="password" 
                      className="form-input"
                      value={createForm.password}
                      onChange={(e) => setCreateForm({...createForm, password: e.target.value})}
                      required
                      minLength={8}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input 
                      type="text" 
                      className="form-input"
                      value={createForm.first_name}
                      onChange={(e) => setCreateForm({...createForm, first_name: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input 
                      type="text" 
                      className="form-input"
                      value={createForm.last_name}
                      onChange={(e) => setCreateForm({...createForm, last_name: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input 
                      type="tel" 
                      className="form-input"
                      value={createForm.phone || ''}
                      onChange={(e) => setCreateForm({...createForm, phone: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Enrollment ID</label>
                    <input 
                      type="text" 
                      className="form-input"
                      value={createForm.enrollment_id || ''}
                      onChange={(e) => setCreateForm({...createForm, enrollment_id: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Department</label>
                    <select 
                      className="form-select"
                      value={createForm.department_id || ''}
                      onChange={(e) => setCreateForm({...createForm, department_id: e.target.value || undefined})}
                    >
                      <option value="">Select Department</option>
                      {departments.map(dept => (
                        <option key={dept.id} value={dept.id}>{dept.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Role *</label>
                    <select 
                      className="form-select"
                      value={createForm.role}
                      onChange={(e) => setCreateForm({...createForm, role: e.target.value as any})}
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

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit User</h2>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid form-grid-2">
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input 
                      type="text" 
                      className="form-input"
                      value={editForm.first_name || ''}
                      onChange={(e) => setEditForm({...editForm, first_name: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input 
                      type="text" 
                      className="form-input"
                      value={editForm.last_name || ''}
                      onChange={(e) => setEditForm({...editForm, last_name: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input 
                      type="tel" 
                      className="form-input"
                      value={editForm.phone || ''}
                      onChange={(e) => setEditForm({...editForm, phone: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Enrollment ID</label>
                    <input 
                      type="text" 
                      className="form-input"
                      value={editForm.enrollment_id || ''}
                      onChange={(e) => setEditForm({...editForm, enrollment_id: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Department</label>
                    <select 
                      className="form-select"
                      value={editForm.department_id || ''}
                      onChange={(e) => setEditForm({...editForm, department_id: e.target.value || undefined})}
                    >
                      <option value="">Select Department</option>
                      {departments.map(dept => (
                        <option key={dept.id} value={dept.id}>{dept.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Role</label>
                    <select 
                      className="form-select"
                      value={editForm.role || ''}
                      onChange={(e) => setEditForm({...editForm, role: e.target.value as any})}
                    >
                      {ROLE_OPTIONS.map(role => (
                        <option key={role} value={role}>{role}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select 
                      className="form-select"
                      value={editForm.status || ''}
                      onChange={(e) => setEditForm({...editForm, status: e.target.value as any})}
                    >
                      {STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                </div>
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
        <div className={`toast ${toast.includes('success') ? '' : 'toast-error'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '0.5rem', background: 'none', border: 'none', color: 'inherit' }}>×</button>
        </div>
      )}
    </>
  )
}