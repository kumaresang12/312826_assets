import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_users, create_user, update_user, delete_user } from '../api-client';
import { USER_ROLE_OPTIONS } from '../types';
import type { UserResponse, UserCreate, UserUpdate, UserListParams, UserRole } from '../types';

export default function UsersPage() {
  const [items, setItems] = useState<UserResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<UserListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<UserResponse | null>(null);
  const [form, setForm] = useState<UserCreate>({ full_name: '', email: '', role: 'claims_processor', is_active: true });
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = async (params: UserListParams) => {
    setLoading(true);
    try {
      const res = await list_users(params);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const columns: Column<UserResponse>[] = [
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => <span className="badge pill-blue">{String(v).replace(/_/g, ' ')}</span> },
    { key: 'department', header: 'Department', render: (v) => v || '-' },
    { key: 'is_active', header: 'Status', render: (v) => <span className={`pill ${v ? 'pill-green' : 'pill-gray'}`}>{v ? 'Active' : 'Inactive'}</span> },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn btn-sm btn-secondary" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>Edit</button>
        <button className="btn btn-sm btn-danger" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}>Delete</button>
      </div>
    )},
  ];

  const openCreate = () => {
    setEditing(null);
    setForm({ full_name: '', email: '', role: 'claims_processor', is_active: true });
    setShowModal(true);
  };

  const openEdit = (item: UserResponse) => {
    setEditing(item);
    setForm({ full_name: item.full_name, email: item.email, role: item.role, department: item.department || '', is_active: item.is_active });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editing) {
        const upd: UserUpdate = { full_name: form.full_name, email: form.email, role: form.role, department: form.department, is_active: form.is_active };
        await update_user(editing.id, upd);
        setToast('User updated');
      } else {
        await create_user(form);
        setToast('User created');
      }
      setShowModal(false);
      load(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this user?')) return;
    try {
      await delete_user(id);
      setToast('User deleted');
      load(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Users ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New User</button>
      </div>
      <div className="card">
        <div className="filters">
          <input className="filter-input" placeholder="Search name or email..." value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
          <select className="filter-select" value={filters.role || ''} onChange={(e) => setFilters({ ...filters, role: e.target.value as UserRole || undefined })}>
            <option value="">All Roles</option>
            {USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}
          </select>
          <select className="filter-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={(e) => setFilters({ ...filters, is_active: e.target.value === '' ? undefined : e.target.value === 'true' })}>
            <option value="">All Status</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : <DataTable data={items} columns={columns} />}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">{editing ? 'Edit User' : 'New User'}</span><button className="modal-close" onClick={() => setShowModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Full Name</label><input className="form-input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Email</label><input className="form-input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Role</label><select className="form-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}>{USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Department</label><input className="form-input" value={form.department || ''} onChange={(e) => setForm({ ...form, department: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Active</label><select className="form-select" value={String(form.is_active)} onChange={(e) => setForm({ ...form, is_active: e.target.value === 'true' })}><option value="true">Active</option><option value="false">Inactive</option></select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}