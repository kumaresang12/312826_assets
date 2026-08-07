import { useState, useEffect } from 'react';
import { get_users, create_user, update_user } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { UserResponse, UserCreateRequest, UserUpdateRequest, UserListParams } from '../types';
import { ROLE_OPTIONS, Role } from '../types';
export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<UserListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null);
  const [form, setForm] = useState<UserCreateRequest>({ email: '', password: '', first_name: '', last_name: '', role: 'Employee', manager_id: null });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const [managers, setManagers] = useState<UserResponse[]>([]);
  const loadUsers = async (params: UserListParams) => {
    setLoading(true);
    try {
      const res = await get_users({ ...params, page, page_size: 20 });
      setUsers(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    }
    setLoading(false);
  };
  const loadManagers = async () => {
    try {
      const res = await get_users({ role: 'Manager', page_size: 100 });
      setManagers(res.items);
    } catch { /* ignore */ }
  };
  useEffect(() => { loadUsers(filters); }, [filters, page]);
  useEffect(() => { loadManagers(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const getRolePill = (role: string) => {
    const colors: Record<string, string> = { Employee: 'pill-blue', Manager: 'pill-purple', Admin: 'pill-red' };
    return <span className={`pill ${colors[role] || 'pill-gray'}`}>{role}</span>;
  };
  const columns: Column<UserResponse>[] = [
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => getRolePill(String(v)) },
    { key: 'manager_name', header: 'Manager', render: (v) => v || '—' },
    { key: 'is_active', header: 'Status', render: (v) => <span className={`pill ${v ? 'pill-green' : 'pill-gray'}`}>{v ? 'Active' : 'Inactive'}</span> },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>✏️</button>
        <label className="toggle" onClick={(e) => e.stopPropagation()}>
          <input type="checkbox" checked={row.is_active} onChange={() => toggleActive(row)} />
          <span className="toggle-slider"></span>
        </label>
      </div>
    )}
  ];
  const openCreate = () => {
    setEditingUser(null);
    setForm({ email: '', password: '', first_name: '', last_name: '', role: 'Employee', manager_id: null });
    setShowModal(true);
  };
  const openEdit = (user: UserResponse) => {
    setEditingUser(user);
    setForm({ email: user.email, password: '', first_name: user.first_name, last_name: user.last_name, role: user.role, manager_id: user.manager_id });
    setShowModal(true);
  };
  const toggleActive = async (user: UserResponse) => {
    try {
      await update_user(user.id, { is_active: !user.is_active });
      setToast({ type: 'success', message: `User ${!user.is_active ? 'activated' : 'deactivated'}` });
      loadUsers(filters);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingUser) {
        const updateData: UserUpdateRequest = { first_name: form.first_name, last_name: form.last_name, role: form.role, manager_id: form.manager_id };
        await update_user(editingUser.id, updateData);
        setToast({ type: 'success', message: 'User updated' });
      } else {
        await create_user(form);
        setToast({ type: 'success', message: 'User created' });
      }
      setShowModal(false);
      loadUsers(filters);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    }
    setSaving(false);
  };
  return (
    <div>
      <div className="topbar">
        <h1 className="page-title">Users</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add User</button>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-item">
            <select className="form-select" value={filters.role || ''} onChange={e => setFilters({ ...filters, role: e.target.value as Role || undefined })}>
              <option value="">All Roles</option>
              {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div className="filter-item">
            <select className="form-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => setFilters({ ...filters, is_active: e.target.value === '' ? undefined : e.target.value === 'true' })}>
              <option value="">All Status</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>
          <div className="filter-item">
            <input type="text" className="form-input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value || undefined })} />
          </div>
        </div>
        <DataTable data={users} columns={columns} loading={loading} emptyMessage="No users found" />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Showing {users.length} of {total} users</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingUser ? 'Edit User' : 'Create User'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {!editingUser && (
                  <>
                    <div className="form-group">
                      <label className="form-label">Email *</label>
                      <input type="email" className="form-input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Password *</label>
                      <input type="password" className="form-input" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required minLength={8} />
                    </div>
                  </>
                )}
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input type="text" className="form-input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input type="text" className="form-input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Role *</label>
                  <select className="form-select" value={form.role} onChange={e => setForm({ ...form, role: e.target.value as Role })} required>
                    {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Manager</label>
                  <select className="form-select" value={form.manager_id || ''} onChange={e => setForm({ ...form, manager_id: e.target.value || null })}>
                    <option value="">None</option>
                    {managers.map(m => <option key={m.id} value={m.id}>{m.full_name}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}>{toast.message}</div>}
    </div>
  );
}