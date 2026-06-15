import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_users, get_user, create_user, update_user, delete_user, get_departments } from '../api-client';
import type { UserResponse, UserCreateRequest, UserUpdateRequest, UserListParams, DepartmentResponse } from '../types';
import { USER_ROLE_OPTIONS, USER_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
export default function UsersPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [selected, setSelected] = useState<UserResponse | null>(null);
  const [filters, setFilters] = useState<UserListParams>({ page: 1, page_size: 20 });
  const [meta, setMeta] = useState({ total: 0, page: 1, page_size: 20, total_pages: 0 });
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<'create' | 'edit' | null>(null);
  const [form, setForm] = useState<UserCreateRequest>({ email: '', first_name: '', last_name: '', role: 'faculty' });
  const [toast, setToast] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [res, depts] = await Promise.all([get_users(filters), get_departments({})]);
        setUsers(res.items);
        setMeta(res.meta);
        setDepartments(depts.items);
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [filters]);
  useEffect(() => {
    if (id) {
      get_user(id).then(u => setSelected(u)).catch(e => setToast((e as Error).message));
    } else { setSelected(null); }
  }, [id]);
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_user(form);
      setModal(null);
      setFilters({ ...filters });
      setToast('User created');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleUpdate = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const data: UserUpdateRequest = { first_name: form.first_name, last_name: form.last_name, role: form.role, department_id: form.department_id, phone: form.phone };
      await update_user(selected.id, data);
      setModal(null);
      setFilters({ ...filters });
      setToast('User updated');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (user: UserResponse) => {
    if (!window.confirm(`Delete ${user.full_name}?`)) return;
    try {
      await delete_user(user.id);
      setFilters({ ...filters });
      setToast('User deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (user: UserResponse) => {
    setSelected(user);
    setForm({ email: user.email, first_name: user.first_name, last_name: user.last_name, role: user.role, department_id: user.department_id, phone: user.phone });
    setModal('edit');
  };
  const columns = [
    { key: 'full_name' as keyof UserResponse, header: 'Name', render: (_: unknown, row: UserResponse) => (
      <div className="user-cell">
        <div className="avatar">{row.first_name[0]}{row.last_name[0]}</div>
        <div className="user-info">
          <div className="user-name">{row.full_name}</div>
          <div className="user-email">{row.email}</div>
        </div>
      </div>
    )},
    { key: 'role' as keyof UserResponse, header: 'Role', render: (v: unknown) => <span className="badge badge-info">{String(v)}</span> },
    { key: 'department_name' as keyof UserResponse, header: 'Department' },
    { key: 'status' as keyof UserResponse, header: 'Status', render: (v: unknown) => (
      <span className={`badge ${v === 'active' ? 'badge-success' : v === 'inactive' ? 'badge-neutral' : 'badge-danger'}`}>{String(v)}</span>
    )},
    { key: 'id' as keyof UserResponse, header: 'Actions', render: (_: unknown, row: UserResponse) => (
      <div className="action-buttons">
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); navigate(`/users/${row.id}`); }}>View</button>
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>Edit</button>
        <button className="btn btn-danger btn-sm" onClick={(e) => { e.stopPropagation(); handleDelete(row); }}>Delete</button>
      </div>
    )}
  ];
  if (selected && !modal) {
    return (
      <>
        <div className="topbar">
          <div>
            <h1 className="page-title">{selected.full_name}</h1>
            <p className="page-subtitle">{selected.email}</p>
          </div>
          <div className="topbar-actions">
            <button className="btn btn-secondary" onClick={() => navigate('/users')}>Back</button>
            <button className="btn btn-primary" onClick={() => openEdit(selected)}>Edit</button>
          </div>
        </div>
        <div className="card">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Role</div><div className="detail-value">{selected.role}</div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`badge ${selected.status === 'active' ? 'badge-success' : 'badge-neutral'}`}>{selected.status}</span></div></div>
            <div className="detail-item"><div className="detail-label">Department</div><div className="detail-value">{selected.department_name || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{selected.phone || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Employee ID</div><div className="detail-value">{selected.employee_id || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">MFA</div><div className="detail-value">{selected.mfa_enabled ? 'Enabled' : 'Disabled'}</div></div>
            <div className="detail-item"><div className="detail-label">Last Login</div><div className="detail-value">{selected.last_login_at ? new Date(selected.last_login_at).toLocaleString() : '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(selected.created_at).toLocaleString()}</div></div>
          </div>
        </div>
      </>
    );
  }
  return (
    <>
      <div className="topbar">
        <div>
          <h1 className="page-title">Users</h1>
          <p className="page-subtitle">Manage system users and permissions</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setForm({ email: '', first_name: '', last_name: '', role: 'faculty' }); setModal('create'); }}>+ Add User</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Name or email..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select className="select" value={filters.role || ''} onChange={e => setFilters({ ...filters, role: e.target.value as UserListParams['role'] || undefined, page: 1 })}>
            <option value="">All Roles</option>
            {USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as UserListParams['status'] || undefined, page: 1 })}>
            <option value="">All Status</option>
            {USER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading-container"><div className="loading-spinner" /></div> : <DataTable data={users} columns={columns} emptyMessage="No users found" />}
        {meta.total_pages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Page {meta.page} of {meta.total_pages} ({meta.total} total)</div>
            <div className="pagination-controls">
              <button className="page-btn" disabled={meta.page === 1} onClick={() => setFilters({ ...filters, page: meta.page - 1 })}>←</button>
              <button className="page-btn" disabled={meta.page === meta.total_pages} onClick={() => setFilters({ ...filters, page: meta.page + 1 })}>→</button>
            </div>
          </div>
        )}
      </div>
      {modal && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{modal === 'create' ? 'Add User' : 'Edit User'}</h2>
              <button className="modal-close" onClick={() => setModal(null)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label required">Email</label>
              <input className="form-input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} disabled={modal === 'edit'} />
            </div>
            <div className="form-group">
              <label className="form-label required">First Name</label>
              <input className="form-input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label required">Last Name</label>
              <input className="form-input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label required">Role</label>
              <select className="form-select" value={form.role} onChange={e => setForm({ ...form, role: e.target.value as UserCreateRequest['role'] })}>
                {USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Department</label>
              <select className="form-select" value={form.department_id || ''} onChange={e => setForm({ ...form, department_id: e.target.value || null })}>
                <option value="">None</option>
                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input className="form-input" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value || null })} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={modal === 'create' ? handleCreate : handleUpdate} disabled={saving}>
                {saving ? 'Saving...' : modal === 'create' ? 'Create' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`} onClick={() => setToast(null)}>{toast}</div>}
    </>
  );
}