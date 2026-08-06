import { useState, useEffect } from 'react';
import { list_users, create_user, update_user, delete_user } from '../api-client';
import type { UserResponse, UserCreate, UserUpdate, UserListParams } from '../types';
import { USER_ROLE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<UserListParams>({});
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null);
  const [form, setForm] = useState<UserCreate>({ email: '', first_name: '', last_name: '', role: 'applicant' });
  const [saving, setSaving] = useState(false);

  const load = async (params: UserListParams) => {
    setLoading(true);
    try {
      const data = await list_users(params);
      setUsers(data.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined }));
    }, 300));
  };

  const openCreate = () => {
    setEditingUser(null);
    setForm({ email: '', first_name: '', last_name: '', role: 'applicant' });
    setShowModal(true);
  };

  const openEdit = (user: UserResponse) => {
    setEditingUser(user);
    setForm({ email: user.email, first_name: user.first_name, last_name: user.last_name, role: user.role });
    setShowModal(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editingUser) {
        const updateData: UserUpdate = { first_name: form.first_name, last_name: form.last_name, role: form.role };
        const updated = await update_user(editingUser.id, updateData);
        setUsers(u => u.map(usr => usr.id === editingUser.id ? updated : usr));
        setToast('User updated');
      } else {
        const created = await create_user(form);
        setUsers(u => [...u, created]);
        setToast('User created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this user?')) return;
    try {
      await delete_user(id);
      setUsers(u => u.filter(usr => usr.id !== id));
      setToast('User deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getRolePill = (role: string) => {
    const map: Record<string, string> = {
      applicant: 'pill-gray', underwriter: 'pill-blue', senior_underwriter: 'pill-blue',
      manager: 'pill-orange', compliance_officer: 'pill-yellow'
    };
    return <span className={`pill ${map[role] || 'pill-gray'}`}>{role.replace('_', ' ')}</span>;
  };

  const formatDate = (date: string) => new Date(date).toLocaleDateString('en-US');

  const columns: Column<UserResponse>[] = [
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: v => getRolePill(v as string) },
    { key: 'is_active', header: 'Status', render: v => v ? <span className="pill pill-green">Active</span> : <span className="pill pill-gray">Inactive</span> },
    { key: 'created_at', header: 'Created', render: v => formatDate(v as string) },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add User</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            placeholder="Name, email..."
            value={searchInput}
            onChange={e => handleSearchChange(e.target.value)}
            style={{ width: 200 }}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select
            value={filters.role || ''}
            onChange={e => setFilters(f => ({ ...f, role: e.target.value as UserListParams['role'] || undefined }))}
          >
            <option value="">All</option>
            {USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            value={filters.is_active === undefined ? '' : String(filters.is_active)}
            onChange={e => setFilters(f => ({ ...f, is_active: e.target.value === '' ? undefined : e.target.value === 'true' }))}
          >
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading users...</div>
        ) : error ? (
          <div className="card-body"><p>Error: {error}</p></div>
        ) : (
          <DataTable
            data={users}
            columns={columns}
            actions={row => (
              <>
                <button className="btn btn-icon btn-sm" onClick={() => openEdit(row)}>✏️</button>
                <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row.id)}>🗑️</button>
              </>
            )}
          />
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editingUser ? 'Edit User' : 'Create User'}</span>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input
                  className="form-input"
                  type="email"
                  value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  disabled={!!editingUser}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">First Name</label>
                  <input className="form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input className="form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Role</label>
                <select className="form-input" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value as UserCreate['role'] }))}>
                  {USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button
                className="btn btn-primary"
                onClick={handleSave}
                disabled={saving || !form.email || !form.first_name || !form.last_name}
              >
                {saving ? 'Saving...' : editingUser ? 'Save' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}