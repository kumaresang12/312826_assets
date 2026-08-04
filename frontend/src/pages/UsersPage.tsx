import React, { useState, useEffect } from 'react'
import type { UserResponse, UserRequest } from '../types'
import { get_users, create_user, update_user, delete_user } from '../api-client'
import { ROLE_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null)
  const [form, setForm] = useState<UserRequest>({
    name: '',
    email: '',
    password: '',
    role: 'teacher',
    phone: ''
  })
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const loadUsers = async () => {
    try {
      setLoading(true)
      const data = await get_users()
      setUsers(data)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadUsers()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleCreate = () => {
    setEditingUser(null)
    setForm({
      name: '',
      email: '',
      password: '',
      role: 'teacher',
      phone: ''
    })
    setShowModal(true)
  }

  const handleEdit = (user: UserResponse) => {
    setEditingUser(user)
    setForm({
      name: user.name,
      email: user.email,
      password: '', // Don't pre-fill password for security
      role: user.role,
      phone: user.phone || ''
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      setSaving(true)
      
      if (editingUser) {
        const updated = await update_user(editingUser.id, form)
        setUsers(prev => prev.map(u => u.id === editingUser.id ? updated : u))
        setToast('User updated successfully')
      } else {
        const created = await create_user(form)
        setUsers(prev => [...prev, created])
        setToast('User created successfully')
      }
      
      setShowModal(false)
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (user: UserResponse) => {
    if (!window.confirm(`Are you sure you want to delete user "${user.name}"?`)) return
    
    try {
      await delete_user(user.id)
      setUsers(prev => prev.filter(u => u.id !== user.id))
      setToast('User deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const columns: Column<UserResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    {
      key: 'role',
      header: 'Role',
      render: (value) => (
        <span className={`badge ${value === 'admin' ? 'badge-primary' : 'badge-secondary'}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'phone', header: 'Phone' },
    {
      key: 'last_login',
      header: 'Last Login',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : 'Never'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button className="icon-btn" onClick={() => handleEdit(row)}>
            ✏️
          </button>
          <button className="icon-btn" onClick={() => handleDelete(row)}>
            🗑️
          </button>
        </div>
      )
    }
  ]

  if (loading) return <div className="loading"><div className="spinner"></div></div>
  if (error) return <div className="error">Error: {error}</div>

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <p className="page-subtitle">Manage user accounts and permissions</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">All Users</h2>
          <button className="btn btn-primary" onClick={handleCreate}>
            + Add User
          </button>
        </div>
        <div className="card-content">
          <DataTable data={users} columns={columns} />
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingUser ? 'Edit User' : 'Create User'}
              </h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-content">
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
                  <label className="form-label">Role *</label>
                  <select
                    className="form-select"
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value as any })}
                    required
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
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingUser ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'error' : ''}`}>
          {toast}
        </div>
      )}
    </div>
  )
}

export default UsersPage