import { useState, useEffect } from 'react';
import { list_users, create_user, update_user, delete_user } from '../api-client';
import type { User, UserCreate, UserUpdate, UserListParams } from '../types';
import { USER_ROLE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [filters, setFilters] = useState<UserListParams>({});
  const [form, setForm] = useState<UserCreate>({ email: '', full_name: '', role: 'team_member' });
  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await list_users(filters);
      setUsers(res.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadUsers(); }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleCreate = async () => {
    try {
      await create_user(form);
      setShowModal(false);
      setForm({ email: '', full_name: '', role: 'team_member' });
      setToast({ message: 'User created successfully', type: 'success' });
      loadUsers();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  const handleUpdate = async () => {
    if (!editingUser) return;
    try {
      const data: UserUpdate = {
        full_name: form.full_name,
        role: form.role,
        avatar_url: form.avatar_url,
        is_active: form.is_active
      };
      await update_user(editingUser.id, data);
      setShowModal(false);
      setEditingUser(null);
      setToast({ message: 'User updated successfully', type: 'success' });
      loadUsers();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  const handleDelete = async (user: User) => {
    if (!window.confirm(`Delete user ${user.full_name}?`)) return;
    try {
      await delete_user(user.id);
      setToast({ message: 'User deleted successfully', type: 'success' });
      loadUsers();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  const handleToggleActive = async (user: User) => {
    try {
      await update_user(user.id, { is_active: !user.is_active });
      setToast({ message: `User ${user.is_active ? 'deactivated' : 'activated'}`, type: 'success' });
      loadUsers();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  const openEdit = (user: User) => {
    setEditingUser(user);
    setForm({ email: user.email, full_name: user.full_name, role: user.role, avatar_url: user.avatar_url, is_active: user.is_active });
    setShowModal(true);
  };
  const columns: Column<User>[] = [
    { key: 'avatar_url', header: 'Avatar', render: (_, row) => <div className="avatar">{row.full_name.charAt(0)}</div> },
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (val) => <span className={`pill pill-${val}`}>{String(val).replace('_', ' ')}</span> },
    { key: 'is_active', header: 'Status', render: (val) => <span className={`pill ${val ? 'pill-active' : 'pill-archived'}`}>{val ? 'Active' : 'Inactive'}</span> },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell" onClick={e => e.stopPropagation()}>
          <button className="action-btn" onClick={() => handleToggleActive(row)}>{row.is_active ? '⏸️' : '▶️'}</button>
          <button className="action-btn" onClick={() => openEdit(row)}>✏️</button>
          <button className="action-btn danger" onClick={() => handleDelete(row)}>🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Users</h1>
          <p className="page-subtitle">Manage system users</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditingUser(null); setForm({ email: '', full_name: '', role: 'team_member' }); setShowModal(true); }}>+ New User</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Search users..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select className="input" value={filters.role || ''} onChange={e => setFilters({ ...filters, role: e.target.value as typeof filters.role || undefined })}>
            <option value="">All Roles</option>
            {USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="input" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => setFilters({ ...filters, is_active: e.target.value === '' ? undefined : e.target.value === 'true' })}>
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
      </div>
      {error && <div className="card" style={{ color: 'var(--error)', marginBottom: 16 }}>{error}</div>}
      <DataTable data={users} columns={columns} loading={loading} keyField="id" />
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingUser ? 'Edit User' : 'Create User'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input className="form-input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} disabled={!!editingUser} />
              </div>
              <div className="form-group">
                <label className="form-label required">Full Name</label>
                <input className="form-input" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Role</label>
                <select className="form-input" value={form.role} onChange={e => setForm({ ...form, role: e.target.value as typeof form.role })}>
                  {USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Avatar URL</label>
                <input className="form-input" value={form.avatar_url || ''} onChange={e => setForm({ ...form, avatar_url: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingUser ? handleUpdate : handleCreate}>{editingUser ? 'Save' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}