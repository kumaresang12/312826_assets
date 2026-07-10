import React, { useState, useEffect } from 'react'
import { get_users, create_user, update_user, delete_user } from '../api-client'
import DataTable from '../components/DataTable'
import type { UserResponse, UserListParams, CreateUserInput } from '../types'
import { ROLE_OPTIONS } from '../types'

export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<UserListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null)
  const [form, setForm] = useState<CreateUserInput>({
    name: '',
    email: '',
    password: '',
    role: 'DEVELOPER'
  })
  const [toast, setToast] = useState<string | null>(null)

  const loadData = async (filterParams?: UserListParams) => {
    try {
      const response = await get_users(filterParams || filters)
      setUsers(response.data)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      await loadData()
      setLoading(false)
    }
    load()
  }, [])

  useEffect(() => {
    loadData(filters)
  }, [filters])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newUser = await create_user(form)
      setUsers([...users, newUser])
      setShowModal(false)
      setForm({ name: '', email: '', password: '', role: 'DEVELOPER' })
      setToast('User created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingUser) return

    try {
      const updatedUser = await update_user(editingUser.id, form)
      setUsers(users.map(u => u.id === editingUser.id ? updatedUser : u))
      setShowModal(false)
      setEditingUser(null)
      setToast('User updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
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
    setForm({
      name: user.name,
      email: user.email,
      password: '', // Don't show existing password
      role: user.role
    })
    setShowModal(true)
  }

  const openCreateModal = () => {
    setEditingUser(null)
    setForm({ name: '', email: '', password: '', role: 'DEVELOPER' })
    setShowModal(true)
  }

  const columns = [
    { key: 'name' as keyof UserResponse, header: 'Name' },
    { key: 'email' as keyof UserResponse, header: 'Email' },
    { 
      key: 'role' as keyof UserResponse, 
      header: 'Role',
      render: (value: string) => (
        <span className={`role-badge role-${value.toLowerCase()}`}>
          {value.replace('_', ' ')}
        </span>
      )
    },
    { 
      key: 'created_at' as keyof UserResponse, 
      header: 'Created',
      render: (value: string) => new Date(value).toLocaleDateString()
    },
    {
      key: 'id' as keyof UserResponse,
      header: 'Actions',
      render: (_: any, row: UserResponse) => (
        <div className="table-actions">
          <button 
            className="btn btn-icon"
            onClick={() => openEditModal(row)}
            title="Edit"
          >
            ✏️
          </button>
          <button 
            className="btn btn-icon"
            onClick={() => handleDelete(row.id)}
            title="Delete"
          >
            🗑️
          </button>
        </div>
      )
    }
  ]

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  return (
    <div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Name</label>
          <input
            type="text"
            className="filter-input"
            value={filters.name || ''}
            onChange={(e) => setFilters({ ...filters, name: e.target.value })}
            placeholder="Filter by name..."
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Email</label>
          <input
            type="text"
            className="filter-input"
            value={filters.email || ''}
            onChange={(e) => setFilters({ ...filters, email: e.target.value })}
            placeholder="Filter by email..."
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select
            className="filter-select"
            value={filters.role || ''}
            onChange={(e) => setFilters({ ...filters, role: e.target.value as any })}
          >
            <option value="">All Roles</option>
            {ROLE_OPTIONS.map(role => (
              <option key={role} value={role}>{role.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="actions-bar">
        <h3>Users</h3>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add User
        </button>
      </div>

      <DataTable
        data={users}
        columns={columns}
        loading={loading}
        emptyMessage="No users found"
      />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingUser ? 'Edit User' : 'Create User'}
              </h3>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>
                ✕
              </button>
            </div>
            <div className="modal-content">
              <form onSubmit={editingUser ? handleEdit : handleCreate}>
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
                <div className="form-group">
                  <label className="form-label">
                    Password {editingUser ? '(leave blank to keep current)' : '*'}
                  </label>
                  <input
                    type="password"
                    className="form-input"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    required={!editingUser}
                    minLength={6}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Role</label>
                  <select
                    className="form-select"
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value as any })}
                  >
                    {ROLE_OPTIONS.map(role => (
                      <option key={role} value={role}>{role.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {editingUser ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}