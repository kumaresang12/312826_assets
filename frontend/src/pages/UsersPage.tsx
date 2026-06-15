import { useState, useEffect } from 'react'
import { list_users, create_user, update_user, delete_user } from '../api-client'
import type { User, UserCreate, UserUpdate, UserListParams } from '../types'
import { USER_ROLE_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'
export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<UserListParams>({ page: 1, page_size: 20 })
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<User | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [form, setForm] = useState<UserCreate>({ username: '', email: '', password: '', first_name: '', last_name: '', role: 'student' })
  const loadData = async () => {
    setLoading(true)
    try {
      const res = await list_users(filters)
      setUsers(res.data)
      setTotal(res.meta.total)
      setTotalPages(res.meta.total_pages)
    } catch (e) { setToast((e as Error).message) }
    finally { setLoading(false) }
  }
  useEffect(() => { loadData() }, [filters])
  const handleSubmit = async () => {
    try {
      if (editing) {
        const updateData: UserUpdate = { first_name: form.first_name, last_name: form.last_name, role: form.role }
        await update_user(editing.id, updateData)
        setToast('User updated')
      } else {
        await create_user(form)
        setToast('User created')
      }
      setShowModal(false)
      setEditing(null)
      setForm({ username: '', email: '', password: '', first_name: '', last_name: '', role: 'student' })
      loadData()
    } catch (e) { setToast((e as Error).message) }
  }
  const handleEdit = (user: User) => {
    setEditing(user)
    setForm({ username: user.username, email: user.email, password: '', first_name: user.first_name, last_name: user.last_name, role: user.role })
    setShowModal(true)
  }
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this user?')) return
    try { await delete_user(id); setToast('User deleted'); loadData() }
    catch (e) { setToast((e as Error).message) }
  }
  const columns: Column<User>[] = [
    { key: 'username', header: 'Username' },
    { key: 'email', header: 'Email' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'role', header: 'Role', render: v => <span className="badge">{String(v)}</span> },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="table-actions">
        <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(r)}>Edit</button>
        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(r.id)}>Delete</button>
      </div>
    )}
  ]
  return (
    <div>
      <div className="page-header">
        <div><h2 className="page-title">Users</h2><p className="page-subtitle">{total} total users</p></div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setForm({ username: '', email: '', password: '', first_name: '', last_name: '', role: 'student' }); setShowModal(true) }}>+ Add User</button>
      </div>
      <div className="filters-bar">
        <input className="input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value || undefined, page: 1 })} />
        <select className="input" value={filters.role || ''} onChange={e => setFilters({ ...filters, role: e.target.value as UserListParams['role'] || undefined, page: 1 })}>
          <option value="">All Roles</option>
          {USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>
      <DataTable data={users} columns={columns} loading={loading} emptyMessage="No users found" />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
          <span>Page {filters.page} of {totalPages}</span>
          <button className="btn btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>{editing ? 'Edit' : 'Add'} User</h3><button className="btn btn-secondary" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Username *</label>
                <input className="input" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} disabled={!!editing} />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input className="input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} disabled={!!editing} />
              </div>
              {!editing && (
                <div className="form-group">
                  <label className="form-label">Password *</label>
                  <input className="input" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
                </div>
              )}
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input className="input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input className="input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Role *</label>
                <select className="input" value={form.role} onChange={e => setForm({ ...form, role: e.target.value as UserCreate['role'] })}>
                  {USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editing ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  )
}