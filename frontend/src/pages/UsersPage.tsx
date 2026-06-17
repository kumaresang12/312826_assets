import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_users, create_user, update_user, delete_user } from '../api-client';
import type { UserResponse, UserCreate, UserUpdate, UserListParams, UserRole } from '../types';
import { USER_ROLE_OPTIONS } from '../types';

export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<UserListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<UserResponse | null>(null);
  const [form, setForm] = useState<UserCreate>({ email: '', first_name: '', last_name: '', role: 'policyholder' });
  const [submitting, setSubmitting] = useState(false);

  const loadData = async (params: UserListParams) => {
    setLoading(true);
    try {
      const data = await list_users(params);
      setUsers(data.items);
      setTotalPages(data.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');

  const columns: Column<UserResponse>[] = [
    { key: 'email', header: 'Email' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'role', header: 'Role', render: v => <span className={`pill pill-${String(v).replace('_', '-')}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'is_active', header: 'Active', render: v => <span className={`active-indicator ${v ? 'active' : 'inactive'}`}></span> },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) },
  ];

  const openCreate = () => {
    setEditItem(null);
    setForm({ email: '', first_name: '', last_name: '', role: 'policyholder' });
    setShowModal(true);
  };

  const openEdit = (item: UserResponse) => {
    setEditItem(item);
    setForm({ email: item.email, first_name: item.first_name, last_name: item.last_name, role: item.role });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const updateData: UserUpdate = { first_name: form.first_name, last_name: form.last_name, role: form.role };
        const updated = await update_user(editItem.id, updateData);
        setUsers(prev => prev.map(u => u.id === editItem.id ? updated : u));
        setToast('User updated');
      } else {
        const created = await create_user(form);
        setUsers(prev => [created, ...prev]);
        setToast('User created');
      }
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async (item: UserResponse) => {
    if (!window.confirm('Delete this user?')) return;
    try {
      await delete_user(item.id);
      setUsers(prev => prev.filter(u => u.id !== item.id));
      setToast('User deleted');
    } catch (e) { setToast((e as Error).message); }
  };

  const toggleActive = async (item: UserResponse) => {
    setSubmitting(true);
    try {
      const updated = await update_user(item.id, { is_active: !item.is_active });
      setUsers(prev => prev.map(u => u.id === item.id ? updated : u));
      setToast(`User ${updated.is_active ? 'activated' : 'deactivated'}`);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  const handleSearch = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300);
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New User</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search users..." defaultValue={filters.search} onChange={e => handleSearch(e.target.value)} />
        <select className="filter-input" value={filters.role || ''} onChange={e => setFilters(f => ({ ...f, role: e.target.value as UserRole || undefined, page: 1 }))}>
          <option value="">All Roles</option>
          {USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-input" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => setFilters(f => ({ ...f, is_active: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}>
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable data={users} columns={columns} actions={row => (
            <div className="action-btns">
              <button className="btn btn-sm btn-secondary" onClick={() => toggleActive(row)} disabled={submitting}>{row.is_active ? 'Deactivate' : 'Activate'}</button>
              <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
              <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
            </div>
          )} />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
            <span>Page {filters.page} of {totalPages}</span>
            <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit User' : 'New User'}</h2><button className="modal-close" onClick={() => setShowModal(false)}>&times;</button></div>
            <div className="modal-body">
              {!editItem && (
                <div className="form-group"><label className="form-label required">Email</label><input className="form-input" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
              )}
              <div className="form-group"><label className="form-label required">First Name</label><input className="form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Last Name</label><input className="form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Role</label><select className="form-select" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value as UserRole }))}>{USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}