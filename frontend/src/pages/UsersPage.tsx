import { useState, useEffect } from 'react';
import { list_users, create_user, update_user, delete_user } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { UserResponse, UserListParams, CreateUserRequest, UpdateUserRequest, Role } from '../types';
import { ROLE_OPTIONS } from '../types';

export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<UserListParams>({});
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editUser, setEditUser] = useState<UserResponse | null>(null);
  const [form, setForm] = useState<CreateUserRequest>({ username: '', email: '', password: '', roles: ['REQUESTER'], active: true });
  const [saving, setSaving] = useState(false);

  const loadUsers = async (p: UserListParams) => {
    setLoading(true);
    try {
      const res = await list_users({ ...p, page });
      setUsers(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadUsers(filters); }, [filters, page]);

  const handleCreate = () => {
    setEditUser(null);
    setForm({ username: '', email: '', password: '', roles: ['REQUESTER'], active: true });
    setModalOpen(true);
  };

  const handleEdit = (user: UserResponse) => {
    setEditUser(user);
    setForm({ username: user.username, email: user.email, password: '', full_name: user.full_name || '', roles: user.roles, active: user.active });
    setModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    try {
      await delete_user(id);
      setUsers(users.filter(u => u.id !== id));
      setToast('User deleted');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleToggleActive = async (user: UserResponse) => {
    try {
      const updated = await update_user(user.id, { active: !user.active });
      setUsers(users.map(u => u.id === user.id ? updated : u));
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editUser) {
        const updateData: UpdateUserRequest = { email: form.email, full_name: form.full_name, roles: form.roles, active: form.active };
        const updated = await update_user(editUser.id, updateData);
        setUsers(users.map(u => u.id === editUser.id ? updated : u));
        setToast('User updated');
      } else {
        const created = await create_user(form);
        setUsers([created, ...users]);
        setToast('User created');
      }
      setModalOpen(false);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = (role: Role, checked: boolean) => {
    if (checked) {
      setForm({ ...form, roles: [...form.roles, role] });
    } else {
      setForm({ ...form, roles: form.roles.filter(r => r !== role) });
    }
  };

  const columns: Column<UserResponse>[] = [
    { key: 'username', header: 'Username' },
    { key: 'email', header: 'Email' },
    { key: 'full_name', header: 'Full Name', render: v => v || '-' },
    { key: 'roles', header: 'Roles', render: (_, row) => (
      <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
        {row.roles.map(r => {
          const cls = r === 'ADMIN' ? 'pill-red' : r === 'AUDITOR' ? 'pill-amber' : r === 'APPROVER_L2' ? 'pill-indigo' : r === 'APPROVER_L1' ? 'pill-green' : 'pill-blue';
          return <span key={r} className={`pill ${cls}`}>{r}</span>;
        })}
      </div>
    )},
    { key: 'active', header: 'Status', render: (_, row) => (
      <span style={{ cursor: 'pointer' }} onClick={() => handleToggleActive(row)}>
        <span className={`dot ${row.active ? 'dot-green' : 'dot-gray'}`}></span>
        {row.active ? 'Active' : 'Inactive'}
      </span>
    )},
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={() => handleEdit(row)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )},
  ];

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">User Management</h2>
          <button className="btn btn-primary" onClick={handleCreate}>+ Add User</button>
        </div>
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label>Search</label>
              <input type="text" placeholder="Username or email" value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value })} />
            </div>
            <div className="filter-group">
              <label>Role</label>
              <select value={filters.role || ''} onChange={e => setFilters({ ...filters, role: e.target.value as Role || undefined })}>
                <option value="">All Roles</option>
                {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label>Status</label>
              <select value={filters.active === undefined ? '' : String(filters.active)} onChange={e => setFilters({ ...filters, active: e.target.value === '' ? undefined : e.target.value === 'true' })}>
                <option value="">All</option>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>
          </div>
          <DataTable data={users} columns={columns} loading={loading} emptyMessage="No users found." />
          <div className="pagination">
            <div className="pagination-info">Showing {users.length} of {total} users</div>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editUser ? 'Edit User' : 'Create User'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {!editUser && (
                  <div className="form-group">
                    <label className="form-label">Username *</label>
                    <input className="form-input" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} required />
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input type="email" className="form-input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
                </div>
                {!editUser && (
                  <div className="form-group">
                    <label className="form-label">Password *</label>
                    <input type="password" className="form-input" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required minLength={8} />
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input className="form-input" value={form.full_name || ''} onChange={e => setForm({ ...form, full_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Roles *</label>
                  <div className="checkbox-group">
                    {ROLE_OPTIONS.map(r => (
                      <label key={r} className="checkbox-item">
                        <input type="checkbox" checked={form.roles.includes(r)} onChange={e => handleRoleChange(r, e.target.checked)} />
                        {r}
                      </label>
                    ))}
                  </div>
                </div>
                <div className="form-group">
                  <label className="checkbox-item">
                    <input type="checkbox" checked={form.active} onChange={e => setForm({ ...form, active: e.target.checked })} />
                    Active
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}