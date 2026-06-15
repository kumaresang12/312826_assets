import { useState, useEffect } from 'react'
import { list_users, create_user, update_user, delete_user } from '../api-client'
import type { UserResponse, UserListParams, CreateUser, UpdateUser } from '../types'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
export default function UsersPage() {
  const [data, setData] = useState<UserResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<UserListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null)
  const [form, setForm] = useState<CreateUser>({ email: '', full_name: '', role: 'officer' })
  const [submitting, setSubmitting] = useState(false)
  const loadData = async () => {
    setLoading(true)
    try {
      const res = await list_users(filters)
      setData(res.items || [])
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { loadData() }, [filters])
  const handleCreate = async () => {
    setSubmitting(true)
    try {
      await create_user(form)
      setShowModal(false)
      setForm({ email: '', full_name: '', role: 'officer' })
      loadData()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSubmitting(false)
    }
  }
  const handleUpdate = async () => {
    if (!editingUser) return
    setSubmitting(true)
    try {
      await update_user(editingUser.id, form as UpdateUser)
      setEditingUser(null)
      setShowModal(false)
      loadData()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSubmitting(false)
    }
  }
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return
    try {
      await delete_user(id)
      loadData()
    } catch (e) {
      setError((e as Error).message)
    }
  }
  const openEdit = (user: UserResponse) => {
    setEditingUser(user)
    setForm({ email: user.email, full_name: user.full_name, role: user.role })
    setShowModal(true)
  }
  const columns: Column<UserResponse>[] = [
    { key: 'id', header: 'ID' },
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role' },
    { key: 'status', header: 'Status' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <>
        <button className="btn btn-sm" onClick={() => openEdit(row)}>Edit</button>
        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>Delete</button>
      </>
    )}
  ]
  return (
    <div className="page">
      <div className="page-header">
        <h1>Users</h1>
        <button className="btn btn-primary" onClick={() => { setEditingUser(null); setForm({ email: '', full_name: '', role: 'officer' }); setShowModal(true); }}>Add User</button>
      </div>
      <div className="filters">
        <input type="text" placeholder="Search by name" onChange={e => setFilters({ ...filters, skip: undefined, limit: undefined })} />
        <select onChange={e => setFilters({ ...filters, role: (e.target.value || undefined) as UserListParams['role'] })}>
          <option value="">All Roles</option>
          <option value="admin">Admin</option>
          <option value="manager">Manager</option>
          <option value="director">Director</option>
          <option value="officer">Officer</option>
          <option value="viewer">Viewer</option>
        </select>
      </div>
      {loading && <div className="loading">Loading...</div>}
      {error && <div className="error">{error}</div>}
      {!loading && !error && data.length === 0 && <div className="empty">No users found.</div>}
      {!loading && !error && data.length > 0 && <DataTable data={data} columns={columns} />}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h2>{editingUser ? 'Edit User' : 'Add User'}</h2>
            <div className="form-group">
              <label>Full Name *</label>
              <input type="text" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Email *</label>
              <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Role</label>
              <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value as CreateUser['role'] })}>
                <option value="officer">Officer</option>
                <option value="manager">Manager</option>
                <option value="director">Director</option>
                <option value="admin">Admin</option>
                <option value="viewer">Viewer</option>
              </select>
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingUser ? handleUpdate : handleCreate} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}