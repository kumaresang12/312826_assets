import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { list_users, create_user, update_user, delete_user, get_user, list_departments } from '../api-client';
import type { User, UserCreate, UserUpdate, Department } from '../types';
import { USER_ROLE_OPTIONS, USER_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
export default function UsersPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [detailUser, setDetailUser] = useState<User | null>(null);
  const [form, setForm] = useState<UserCreate>({ email: '', first_name: '', last_name: '', role: 'faculty', status: 'active', mfa_enabled: false });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{type:'success'|'error',msg:string}|null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [u, d] = await Promise.all([
        list_users({ search: search || undefined, role: roleFilter as UserCreate['role'] || undefined, status: statusFilter as UserCreate['status'] || undefined, page, page_size: 20 }),
        list_departments({ page_size: 100 })
      ]);
      setUsers(u.items);
      setTotal(u.total);
      setDepartments(d.items);
    } catch (e) { setToast({type:'error',msg:(e as Error).message}); }
    setLoading(false);
  };
  useEffect(() => { loadData(); }, [search, roleFilter, statusFilter, page]);
  useEffect(() => {
    if (id) {
      get_user(id).then(setDetailUser).catch(e => setToast({type:'error',msg:(e as Error).message}));
    } else { setDetailUser(null); }
  }, [id]);
  const openCreate = () => { setEditUser(null); setForm({ email: '', first_name: '', last_name: '', role: 'faculty', status: 'active', mfa_enabled: false }); setModalOpen(true); };
  const openEdit = (u: User) => { setEditUser(u); setForm({ email: u.email, first_name: u.first_name, last_name: u.last_name, role: u.role, status: u.status, department_id: u.department_id, phone: u.phone, mfa_enabled: u.mfa_enabled }); setModalOpen(true); };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editUser) { await update_user(editUser.id, form as UserUpdate); setToast({type:'success',msg:'User updated'}); }
      else { await create_user(form); setToast({type:'success',msg:'User created'}); }
      setModalOpen(false);
      loadData();
    } catch (e) { setToast({type:'error',msg:(e as Error).message}); }
    setSaving(false);
  };
  const handleDelete = async (u: User) => {
    if (!window.confirm(`Delete user ${u.first_name} ${u.last_name}?`)) return;
    try { await delete_user(u.id); setToast({type:'success',msg:'User deleted'}); loadData(); }
    catch (e) { setToast({type:'error',msg:(e as Error).message}); }
  };
  const columns = [
    { key: 'first_name' as keyof User, header: 'Name', render: (_: User[keyof User], r: User) => <span className="table-cell-primary">{r.first_name} {r.last_name}</span> },
    { key: 'email' as keyof User, header: 'Email' },
    { key: 'role' as keyof User, header: 'Role', render: (v: User[keyof User]) => <span className="pill pill-info">{String(v)}</span> },
    { key: 'status' as keyof User, header: 'Status', render: (v: User[keyof User]) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'last_login_at' as keyof User, header: 'Last Login', render: (v: User[keyof User]) => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'id' as keyof User, header: 'Actions', render: (_: User[keyof User], r: User) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="action-btn" onClick={() => openEdit(r)}><svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg></button>
        <button className="action-btn danger" onClick={() => handleDelete(r)}><svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
      </div>
    )}
  ];
  const renderModal = () => (
    <div className="modal-overlay" onClick={() => setModalOpen(false)}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{editUser ? 'Edit User' : 'Add User'}</h3>
          <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
        </div>
        <div className="modal-body">
          <div className="form-row">
            <div className="form-group"><label className="form-label">First Name <span className="required">*</span></label><input className="form-input" value={form.first_name} onChange={e => setForm({...form, first_name: e.target.value})} /></div>
            <div className="form-group"><label className="form-label">Last Name <span className="required">*</span></label><input className="form-input" value={form.last_name} onChange={e => setForm({...form, last_name: e.target.value})} /></div>
          </div>
          <div className="form-group"><label className="form-label">Email <span className="required">*</span></label><input type="email" className="form-input" value={form.email} onChange={e => setForm({...form, email: e.target.value})} /></div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Role <span className="required">*</span></label><select className="form-input" value={form.role} onChange={e => setForm({...form, role: e.target.value as UserCreate['role']})}>{USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
            <div className="form-group"><label className="form-label">Status</label><select className="form-input" value={form.status} onChange={e => setForm({...form, status: e.target.value as UserCreate['status']})}>{USER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
          </div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Department</label><select className="form-input" value={form.department_id || ''} onChange={e => setForm({...form, department_id: e.target.value || null})}><option value="">None</option>{departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
            <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone || ''} onChange={e => setForm({...form, phone: e.target.value || null})} /></div>
          </div>
          <div className="form-group"><label className="checkbox-wrapper"><input type="checkbox" checked={form.mfa_enabled} onChange={e => setForm({...form, mfa_enabled: e.target.checked})} /> Enable MFA</label></div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
        </div>
      </div>
    </div>
  );
  if (detailUser) {
    return (
      <div>
        <div className="page-header">
          <div>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/users')}>&larr; Back to Users</button>
            <h1 className="page-title">{detailUser.first_name} {detailUser.last_name}</h1>
          </div>
          <button className="btn btn-primary" onClick={() => openEdit(detailUser)}>Edit User</button>
        </div>
        <div className="card"><div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{detailUser.email}</div></div>
            <div className="detail-item"><div className="detail-label">Role</div><div className="detail-value"><span className="pill pill-info">{detailUser.role}</span></div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${detailUser.status}`}>{detailUser.status}</span></div></div>
            <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{detailUser.phone || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">MFA Enabled</div><div className="detail-value">{detailUser.mfa_enabled ? 'Yes' : 'No'}</div></div>
            <div className="detail-item"><div className="detail-label">Last Login</div><div className="detail-value">{detailUser.last_login_at ? new Date(detailUser.last_login_at).toLocaleString() : '-'}</div></div>
          </div>
        </div></div>
        {modalOpen && renderModal()}
        {toast && <div className={`toast toast-${toast.type}`} onClick={() => setToast(null)}><span className="toast-message">{toast.msg}</span></div>}
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Users</h1><p className="page-subtitle">Manage system users and roles</p></div>
        <button className="btn btn-primary" onClick={openCreate}><svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="18" height="18"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>Add User</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group"><label className="filter-label">Search</label><input className="input" placeholder="Search users..." value={search} onChange={e => setSearch(e.target.value)} /></div>
        <div className="filter-group"><label className="filter-label">Role</label><select className="input" value={roleFilter} onChange={e => setRoleFilter(e.target.value)}><option value="">All Roles</option>{USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Status</label><select className="input" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}><option value="">All Statuses</option>{USER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
      </div>
      <div className="card">
        <DataTable data={users} columns={columns} loading={loading} onRowClick={r => navigate(`/users/${r.id}`)} emptyMessage="No users found." />
        {total > 20 && (
          <div className="pagination">
            <span className="pagination-info">Showing {(page-1)*20+1}-{Math.min(page*20,total)} of {total}</span>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={page===1} onClick={() => setPage(p=>p-1)}>&lt;</button>
              <button className="pagination-btn active">{page}</button>
              <button className="pagination-btn" disabled={page*20>=total} onClick={() => setPage(p=>p+1)}>&gt;</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && renderModal()}
      {toast && <div className={`toast toast-${toast.type}`} onClick={() => setToast(null)}><span className="toast-message">{toast.msg}</span></div>}
    </div>
  );
}