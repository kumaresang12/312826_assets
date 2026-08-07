import { useState, useEffect } from 'react';
import { get_users, create_user, update_user, delete_user } from '../api-client';
import type { User, UserCreate, UserUpdate, UserListParams } from '../types';
import { USER_ROLE_OPTIONS, USER_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<UserListParams>({});
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [form, setForm] = useState<UserCreate>({ email: '', full_name: '', role: 'employee', password: '', status: 'active' });
  const [toast, setToast] = useState<string | null>(null);
  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await get_users({ ...filters, page, page_size: pageSize });
      setUsers(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadUsers(); }, [filters, page]);
  const handleCreate = () => {
    setEditing(null);
    setForm({ email: '', full_name: '', role: 'employee', password: '', status: 'active' });
    setShowModal(true);
  };
  const handleEdit = (user: User) => {
    setEditing(user);
    setForm({ email: user.email, full_name: user.full_name, role: user.role, password: '', status: user.status, department: user.department });
    setShowModal(true);
  };
  const handleDelete = async (user: User) => {
    if (!window.confirm(`Delete user ${user.full_name}?`)) return;
    try {
      await delete_user(user.id);
      setToast('User deleted');
      loadUsers();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        const updateData: UserUpdate = { full_name: form.full_name, role: form.role, status: form.status, department: form.department };
        await update_user(editing.id, updateData);
        setToast('User updated');
      } else {
        await create_user(form);
        setToast('User created');
      }
      setShowModal(false);
      loadUsers();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<User>[] = [
    { key: 'full_name', header: 'Full Name', sortable: true },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: v => <span className="badge badge-blue">{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`badge user-status-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'department', header: 'Department', render: v => v || '-' },
    { key: 'actions', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="icon-btn" onClick={() => handleEdit(row)}><svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg></button>
        <button className="icon-btn" onClick={() => handleDelete(row)}><svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Add User</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select className="filter-input" value={filters.role || ''} onChange={e => setFilters({ ...filters, role: e.target.value as UserListParams['role'] || undefined })}>
            <option value="">All</option>
            {USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-input" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as UserListParams['status'] || undefined })}>
            <option value="">All</option>
            {USER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable data={users} columns={columns} loading={loading} />
        <div className="pagination">
          <span className="pagination-info">Showing {users.length} of {total}</span>
          <div className="pagination-controls">
            <button className="pagination-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <span>Page {page}</span>
            <button className="pagination-btn" disabled={users.length < pageSize} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit User' : 'New User'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="form-input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required disabled={!!editing} />
                </div>
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input className="form-input" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Role</label>
                  <select className="form-select" value={form.role} onChange={e => setForm({ ...form, role: e.target.value as UserCreate['role'] })}>
                    {USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as UserCreate['status'] })}>
                    {USER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <input className="form-input" value={form.department || ''} onChange={e => setForm({ ...form, department: e.target.value || null })} />
                </div>
                {!editing && (
                  <div className="form-group">
                    <label className="form-label">Password</label>
                    <input className="form-input" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required minLength={6} />
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editing ? 'Save' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}