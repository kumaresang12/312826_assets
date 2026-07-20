import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_users, create_user, update_user } from '../api-client'
import type { UserResponse, UserRequest, UserListParams } from '../types'
import { USER_ROLE_OPTIONS, USER_STATUS_OPTIONS } from '../types'

export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<UserListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null)
  const [form, setForm] = useState<UserRequest>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    role: 'nurse',
    department: '',
    license_number: '',
    status: 'active'
  })
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const loadUsers = async (params: UserListParams = {}) => {
    try {
      setLoading(true)
      setError(null)
      const response = await get_users(params)
      setUsers(response.data)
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

  const handleFilterChange = (key: keyof UserListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      if (editingUser) {
        const updated = await update_user(editingUser.id, form)
        setUsers(prev => prev.map(u => u.id === updated.id ? updated : u))
        setToast('User updated successfully')
      } else {
        const created = await create_user(form)
        setUsers(prev => [created, ...prev])
        setToast('User created successfully')
      }
      setShowModal(false)
      setEditingUser(null)
      setForm({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        role: 'nurse',
        department: '',
        license_number: '',
        status: 'active'
      })
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (user: UserResponse) => {
    setEditingUser(user)
    setForm({
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      phone: user.phone || '',
      role: user.role,
      department: user.department || '',
      license_number: user.license_number || '',
      status: user.status
    })
    setShowModal(true)
  }

  const handleStatusChange = async (user: UserResponse, newStatus: string) => {
    try {
      const updated = await update_user(user.id, {
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        department: user.department,
        license_number: user.license_number,
        status: newStatus as any
      })
      setUsers(prev => prev.map(u => u.id === updated.id ? updated : u))
      setToast('Status updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const columns: Column<UserResponse>[] = [
    { key: 'employee_id', header: 'Employee ID' },
    { 
      key: 'first_name', 
      header: 'Full Name',
      render: (_, row) => `${row.first_name} ${row.last_name}`
    },
    { key: 'email', header: 'Email' },
    {
      key: 'role',
      header: 'Role',
      render: (value) => String(value).charAt(0).toUpperCase() + String(value).slice(1)
    },
    { key: 'department', header: 'Department' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          value={String(value)}
          onChange={(e) => handleStatusChange(row, e.target.value)}
          className={`status-pill status-${value}`}
        >
          {USER_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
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
        <h1 className="page-title">Users</h1>
        <button onClick={() => setShowModal(true)} className="btn btn-primary">
          + Add User
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search by name or email"
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select
            className="select"
            value={filters.role || ''}
            onChange={(e) => handleFilterChange('role', e.target.value)}
          >
            <option value="">All</option>
            {USER_ROLE_OPTIONS.map(role => (
              <option key={role} value={role}>{role}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All</option>
            {USER_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        data={users}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No users found"
      />

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingUser ? 'Edit User' : 'Add New User'}
              </h2>
              <button onClick={() => setShowModal(false)} className="modal-close">×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleSubmit}>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label required">First Name</label>
                    <input
                      type="text"
                      className="input"
                      required
                      value={form.first_name}
                      onChange={(e) => setForm(prev => ({ ...prev, first_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Last Name</label>
                    <input
                      type="text"
                      className="input"
                      required
                      value={form.last_name}
                      onChange={(e) => setForm(prev => ({ ...prev, last_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Email</label>
                    <input
                      type="email"
                      className="input"
                      required
                      value={form.email}
                      onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      className="input"
                      value={form.phone}
                      onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Role</label>
                    <select
                      className="select"
                      required
                      value={form.role}
                      onChange={(e) => setForm(prev => ({ ...prev, role: e.target.value as any }))}
                    >
                      {USER_ROLE_OPTIONS.map(role => (
                        <option key={role} value={role}>{role}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Department</label>
                    <input
                      type="text"
                      className="input"
                      value={form.department}
                      onChange={(e) => setForm(prev => ({ ...prev, department: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">License Number</label>
                    <input
                      type="text"
                      className="input"
                      value={form.license_number}
                      onChange={(e) => setForm(prev => ({ ...prev, license_number: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="select"
                      value={form.status}
                      onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as any }))}
                    >
                      {USER_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-actions">
                  <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" disabled={submitting} className="btn btn-primary">
                    {submitting ? 'Saving...' : editingUser ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}