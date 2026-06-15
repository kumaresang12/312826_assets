import { useState, useEffect } from 'react';
import { list_users, create_user, update_user, delete_user } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { UserResponse, UserCreateRequest, UserUpdateRequest } from '../types';
import { USER_ROLE_OPTIONS } from '../types';
export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState<UserResponse | null>(null);
  const [form, setForm] = useState<UserCreateRequest>({ email: '', full_name: '', role: 'team_member' });
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadUsers = async () => {
    setLoading(true);
    try {
      const data = await list_users({ search: search || undefined, role: roleFilter as UserCreateRequest['role'] || undefined });
      setUsers(data.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadUsers();
  }, [roleFilter]);
  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => { loadUsers(); }, 300);
    setDebounce(timeout);
    return () => clearTimeout(timeout);
  }, [search]);
  const handleCreate = async () => {
    try {
      await create_user(form);
      setShowModal(false);
      setForm({ email: '', full_name: '', role: 'team_member' });
      setToast('User created successfully');
      loadUsers();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editUser) return;
    try {
      const updateData: UserUpdateRequest = {
        full_name: form.full_name,
        role: form.role
      };
      await update_user(editUser.id, updateData);
      setEditUser(null);
      setShowModal(false);
      setToast('User updated successfully');
      loadUsers();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (user: UserResponse) => {
    if (!window.confirm(`Delete user ${user.full_name}?`)) return;
    try {
      await delete_user(user.id);
      setToast('User deleted');
      loadUsers();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (user: UserResponse) => {
    setEditUser(user);
    setForm({ email: user.email, full_name: user.full_name, role: user.role });
    setShowModal(true);
  };
  const columns: Column<UserResponse>[] = [
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'is_active', header: 'Status', render: (v) => <span className={`pill ${v ? 'pill-active' : 'pill-archived'}`}>{v ? 'Active' : 'Inactive'}</span> },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="action-btn" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>✏️</button>
        <button className="action-btn danger" onClick={(e) => { e.stopPropagation(); handleDelete(row); }}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Users</h1>
          <p className="page-subtitle">Manage system users</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditUser(null); setForm({ email: '', full_name: '', role: 'team_member' }); setShowModal(true); }}>
          + Create User
        </button>
      </div>
      <div className="filters-bar">
        <div className="filter-group search-input">
          <span className="search-icon">🔍</span>
          <input type="text" className="input" placeholder="Search users..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select className="input" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
            <option value="">All Roles</option>
            {USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable data={users} columns={columns} loading={loading} emptyMessage="No users found" />
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editUser ? 'Edit User' : 'Create User'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="input form-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} disabled={!!editUser} />
              </div>
              <div className="form-group">
                <label className="form-label required">Full Name</label>
                <input type="text" className="input form-input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Role</label>
                <select className="input form-input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as UserCreateRequest['role'] })}>
                  {USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editUser ? handleUpdate : handleCreate}>
                {editUser ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}