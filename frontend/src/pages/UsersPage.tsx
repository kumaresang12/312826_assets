import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_users, create_user, update_user, delete_user } from '../api-client';
import type { UserResponse, UserCreate, UserUpdate, UserListParams } from '../types';
import { USER_ROLE_OPTIONS } from '../types';
const roleColors: Record<string, string> = {
  policyholder: 'pill-blue', claims_processor: 'pill-indigo', underwriter: 'pill-purple',
  settlement_specialist: 'pill-teal', finance: 'pill-green', auditor: 'pill-orange'
};
export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<UserListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState<UserResponse | null>(null);
  const [form, setForm] = useState<UserCreate>({ email: '', first_name: '', last_name: '', role: 'claims_processor' });
  const [editForm, setEditForm] = useState<UserUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: UserListParams) => {
    setLoading(true);
    try {
      const res = await list_users(params);
      setUsers(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
      setError(null);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val || undefined, page: 1 })), 300));
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_user(form);
      setShowCreate(false);
      setForm({ email: '', first_name: '', last_name: '', role: 'claims_processor' });
      setToast('User created');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleUpdate = async () => {
    if (!showEdit) return;
    setSubmitting(true);
    try {
      await update_user(showEdit.id, editForm);
      setShowEdit(null);
      setToast('User updated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this user?')) return;
    try {
      await delete_user(id);
      setToast('User deleted');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const columns: Column<UserResponse>[] = [
    { key: 'email', header: 'Email' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'role', header: 'Role', render: v => <span className={`pill ${roleColors[v as string]}`}>{(v as string).replace('_', ' ')}</span> },
    { key: 'is_active', header: 'Status', render: v => <span className={`pill ${v ? 'pill-green' : 'pill-red'}`}>{v ? 'Active' : 'Inactive'}</span> },
    { key: 'created_at', header: 'Created', render: v => formatDate(v as string) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Users ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ New User</button>
      </div>
      <div className="card">
        <div className="filters">
          <input className="filter-input" placeholder="Search users..." onChange={e => handleSearch(e.target.value)} />
          <select className="filter-select" value={filters.role || ''} onChange={e => setFilters(f => ({ ...f, role: e.target.value as UserListParams['role'] || undefined, page: 1 }))}>
            <option value="">All Roles</option>
            {USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
          </select>
          <select className="filter-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => setFilters(f => ({ ...f, is_active: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}>
            <option value="">All Status</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error">{error}</div> : (
          <>
            <DataTable data={users} columns={columns} actions={row => (
              <>
                <button className="icon-btn" onClick={() => { setShowEdit(row); setEditForm({ first_name: row.first_name, last_name: row.last_name, role: row.role, phone: row.phone || '', is_active: row.is_active }); }}>✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
              </>
            )} />
            <div className="pagination">
              <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <span>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">New User</h2><button className="modal-close" onClick={() => setShowCreate(false)}>×</button></div>
            <div className="form-group"><label className="form-label required">Email</label>
              <input type="email" className="form-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label required">First Name</label>
              <input className="form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label required">Last Name</label>
              <input className="form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label required">Role</label>
              <select className="form-select" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value as typeof form.role }))}>
                {USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group"><label className="form-label">Phone</label>
              <input className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting || !form.email || !form.first_name || !form.last_name} onClick={handleCreate}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit User</h2><button className="modal-close" onClick={() => setShowEdit(null)}>×</button></div>
            <div className="form-group"><label className="form-label">First Name</label>
              <input className="form-input" value={editForm.first_name || ''} onChange={e => setEditForm(f => ({ ...f, first_name: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label">Last Name</label>
              <input className="form-input" value={editForm.last_name || ''} onChange={e => setEditForm(f => ({ ...f, last_name: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label">Role</label>
              <select className="form-select" value={editForm.role || ''} onChange={e => setEditForm(f => ({ ...f, role: e.target.value as typeof editForm.role }))}>
                {USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group"><label className="form-label">Phone</label>
              <input className="form-input" value={editForm.phone || ''} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label">Active</label>
              <select className="form-select" value={editForm.is_active === undefined ? '' : String(editForm.is_active)} onChange={e => setEditForm(f => ({ ...f, is_active: e.target.value === 'true' }))}>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowEdit(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleUpdate}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}