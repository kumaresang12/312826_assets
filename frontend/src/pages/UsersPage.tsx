import { useState, useEffect } from 'react';
import { list_users, create_user, update_user, delete_user, list_tenants } from '../api-client';
import type { UserResponse, UserCreate, UserListParams, TenantResponse } from '../types';
import { USER_ROLE_OPTIONS, USER_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function UsersPage() {
  const [data, setData] = useState<UserResponse[]>([]);
  const [tenants, setTenants] = useState<TenantResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<UserListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<UserResponse | null>(null);
  const [form, setForm] = useState<UserCreate>({ email: '', first_name: '', last_name: '', role: 'student', tenant_id: '', status: 'pending' });
  const [toast, setToast] = useState<string | null>(null);
  const load = async () => {
    setLoading(true);
    try {
      const [res, t] = await Promise.all([list_users(filters), list_tenants({ page_size: 100 })]);
      setData(res.items); setTotal(res.total); setTotalPages(res.total_pages);
      setTenants(t.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [filters]);
  const handleCreate = () => { setEditItem(null); setForm({ email: '', first_name: '', last_name: '', role: 'student', tenant_id: tenants[0]?.id || '', status: 'pending' }); setModalOpen(true); };
  const handleEdit = (item: UserResponse) => { setEditItem(item); setForm({ email: item.email, first_name: item.first_name, last_name: item.last_name, role: item.role, tenant_id: item.tenant_id, status: item.status, phone: item.phone || undefined }); setModalOpen(true); };
  const handleDelete = async (item: UserResponse) => { if (window.confirm(`Delete ${item.full_name}?`)) { try { await delete_user(item.id); setToast('Deleted'); load(); } catch (e) { setToast((e as Error).message); } } };
  const handleSubmit = async () => { try { if (editItem) { await update_user(editItem.id, form); } else { await create_user(form); } setModalOpen(false); setToast('Saved'); load(); } catch (e) { setToast((e as Error).message); } };
  const columns: Column<UserResponse>[] = [
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: v => <span className="pill blue">{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${v === 'active' ? 'green' : v === 'pending' ? 'yellow' : 'gray'}`}>{String(v)}</span> },
    { key: 'tenant_name', header: 'Tenant' },
    { key: 'last_login_at', header: 'Last Login', render: v => v ? new Date(String(v)).toLocaleDateString() : '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Users</h1><p className="page-subtitle">Manage system users</p></div>
        <button className="btn btn-primary" onClick={handleCreate}><svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>Add User</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group search-input"><svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg><input className="input" placeholder="Search users..." value={filters.search || ''} onChange={e => setFilters({...filters, search: e.target.value, page: 1})} /></div>
        <div className="filter-group"><label className="filter-label">Role</label><select className="select" value={filters.role || ''} onChange={e => setFilters({...filters, role: e.target.value as UserListParams['role'] || undefined, page: 1})}><option value="">All</option>{USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Status</label><select className="select" value={filters.status || ''} onChange={e => setFilters({...filters, status: e.target.value as UserListParams['status'] || undefined, page: 1})}><option value="">All</option>{USER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
      </div>
      <DataTable data={data} columns={columns} loading={loading} onRowClick={handleEdit} actions={row => (<><button className="btn btn-secondary btn-sm btn-icon" onClick={() => handleEdit(row)}><svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg></button><button className="btn btn-danger btn-sm btn-icon" onClick={() => handleDelete(row)}><svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button></>)} />
      <div className="pagination"><span className="pagination-info">Showing {data.length} of {total}</span><div className="pagination-btns"><button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters({...filters, page: (filters.page || 1) - 1})}>Previous</button><button className="pagination-btn active">{filters.page}</button><button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters({...filters, page: (filters.page || 1) + 1})}>Next</button></div></div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}><div className="modal" onClick={e => e.stopPropagation()}>
          <div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit User' : 'Add User'}</h2><button className="modal-close" onClick={() => setModalOpen(false)}>×</button></div>
          <div className="modal-body">
            <div className="form-row"><div className="form-group"><label className="form-label required">First Name</label><input className="form-input" value={form.first_name} onChange={e => setForm({...form, first_name: e.target.value})} /></div><div className="form-group"><label className="form-label required">Last Name</label><input className="form-input" value={form.last_name} onChange={e => setForm({...form, last_name: e.target.value})} /></div></div>
            <div className="form-group"><label className="form-label required">Email</label><input className="form-input" type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} /></div>
            <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone || ''} onChange={e => setForm({...form, phone: e.target.value})} /></div>
            <div className="form-row">
              <div className="form-group"><label className="form-label required">Role</label><select className="form-select" value={form.role} onChange={e => setForm({...form, role: e.target.value as UserCreate['role']})}>{USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Tenant</label><select className="form-select" value={form.tenant_id} onChange={e => setForm({...form, tenant_id: e.target.value})}>{tenants.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
            </div>
            <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status} onChange={e => setForm({...form, status: e.target.value as UserCreate['status']})}>{USER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
          </div>
          <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button></div>
        </div></div>
      )}
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}