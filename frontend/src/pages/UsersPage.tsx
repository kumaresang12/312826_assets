import { useState, useEffect } from 'react';
import { get_users, create_user, update_user, delete_user } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { USER_ROLE_OPTIONS, USER_STATUS_OPTIONS } from '../types';
import type { UserResponse, UserCreate, UserUpdate, UserListParams } from '../types';
export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<UserListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null);
  const [form, setForm] = useState<UserCreate>({ name: '', email: '', role: 'member', status: 'pending' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadUsers = async (params: UserListParams) => {
    setLoading(true);
    try {
      const res = await get_users(params);
      setUsers(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadUsers(filters);
  }, [filters]);
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: value || undefined, page: 1 })), 300));
  };
  const openCreateModal = () => {
    setEditingUser(null);
    setForm({ name: '', email: '', role: 'member', status: 'pending' });
    setModalOpen(true);
  };
  const openEditModal = (user: UserResponse) => {
    setEditingUser(user);
    setForm({ name: user.name, email: user.email, role: user.role, status: user.status, department: user.department, avatar_url: user.avatar_url });
    setModalOpen(true);
  };
  const closeModal = () => {
    setModalOpen(false);
    setEditingUser(null);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingUser) {
        const updated = await update_user(editingUser.id, form as UserUpdate);
        setUsers(users.map(u => u.id === updated.id ? updated : u));
        showToast('User updated successfully');
      } else {
        const created = await create_user(form);
        setUsers([created, ...users]);
        showToast('User created successfully');
      }
      closeModal();
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (user: UserResponse) => {
    if (!window.confirm(`Delete user "${user.name}"?`)) return;
    try {
      await delete_user(user.id);
      setUsers(users.filter(u => u.id !== user.id));
      showToast('User deleted successfully');
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const columns: Column<UserResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => <span className={`pill pill-${v === 'admin' ? 'purple' : v === 'manager' ? 'blue' : 'gray'}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v === 'active' ? 'green' : v === 'pending' ? 'yellow' : 'gray'}`}>{String(v)}</span> },
    { key: 'department', header: 'Department', render: (v) => String(v ?? '-') },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ New User</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Search name or email..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select className="filter-select" onChange={e => setFilters(f => ({ ...f, role: e.target.value as UserListParams['role'] || undefined, page: 1 }))}>
            <option value="">All Roles</option>
            {USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" onChange={e => setFilters(f => ({ ...f, status: e.target.value as UserListParams['status'] || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {USER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="table-container">
        {loading ? <div className="loading">Loading users...</div> : error ? <div className="empty-state"><p>{error}</p></div> : (
          <>
            <DataTable data={users} columns={columns} keyField="id" actions={(user) => (
              <>
                <button className="icon-btn edit" onClick={() => openEditModal(user)} title="Edit">✏️</button>
                <button className="icon-btn delete" onClick={() => handleDelete(user)} title="Delete">🗑️</button>
              </>
            )} />
            <div className="pagination">
              <div className="pagination-info">Showing {users.length} of {total} users</div>
              <div className="pagination-btns">
                <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <button className="btn btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingUser ? 'Edit User' : 'New User'}</h2>
              <button className="icon-btn" onClick={closeModal}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input type="text" className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Email</label>
                  <input type="email" className="form-input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Role</label>
                  <select className="form-select" value={form.role} onChange={e => setForm({ ...form, role: e.target.value as UserCreate['role'] })} required>
                    {USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || 'pending'} onChange={e => setForm({ ...form, status: e.target.value as UserCreate['status'] })}>
                    {USER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <input type="text" className="form-input" value={form.department || ''} onChange={e => setForm({ ...form, department: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Avatar URL</label>
                  <input type="url" className="form-input" value={form.avatar_url || ''} onChange={e => setForm({ ...form, avatar_url: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving || !form.name || !form.email}>{saving ? 'Saving...' : editingUser ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}