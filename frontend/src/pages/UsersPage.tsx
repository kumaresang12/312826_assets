import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_users, create_user, update_user, delete_user } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { UserResponse, UserListParams, UserCreateRequest, UserUpdateRequest } from '../types';
import { ROLE_OPTIONS, STATUS_OPTIONS } from '../types';
export default function UsersPage() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<UserListParams>({ page: 1, page_size: 20 });
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editUser, setEditUser] = useState<UserResponse | null>(null);
  const [form, setForm] = useState<UserCreateRequest>({ email: '', password: '', full_name: '', role: 'registration_staff' });
  const [editForm, setEditForm] = useState<UserUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadUsers = async (p: UserListParams) => {
    setLoading(true);
    try {
      const res = await list_users(p);
      setUsers(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadUsers(filters); }, [filters]);
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => { setFilters({ ...filters, search: value, page: 1 }); }, 300));
  };
  const openCreate = () => {
    setEditUser(null);
    setForm({ email: '', password: '', full_name: '', role: 'registration_staff' });
    setModalOpen(true);
  };
  const openEdit = (u: UserResponse) => {
    setEditUser(u);
    setEditForm({ full_name: u.full_name, role: u.role, status: u.status });
    setModalOpen(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editUser) {
        await update_user(editUser.id, editForm);
        setToast('User updated successfully');
      } else {
        await create_user(form);
        setToast('User created successfully');
      }
      setModalOpen(false);
      loadUsers(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDeactivate = async (id: string) => {
    if (!window.confirm('Are you sure you want to deactivate this user?')) return;
    try {
      await delete_user(id);
      setToast('User deactivated');
      loadUsers(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<UserResponse>[] = [
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: v => <span className={`pill ${v === 'admin' ? 'pill-purple' : 'pill-blue'}`}>{v as string}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${v === 'active' ? 'pill-green' : 'pill-gray'}`}>{v as string}</span> },
    { key: 'last_login_at', header: 'Last Login', render: v => v ? new Date(v as string).toLocaleString() : 'Never' },
    { key: 'created_at', header: 'Created', render: v => new Date(v as string).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => navigate(`/users/${row.id}`)}>👁️</button>
        <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
        <button className="icon-btn danger" onClick={() => handleDeactivate(row.id)}>🚫</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Users ({total})</h2>
        <button className="btn btn-primary" onClick={openCreate}>+ Add User</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Name or email..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select className="filter-select" value={filters.role || ''} onChange={e => setFilters({ ...filters, role: e.target.value as UserListParams['role'], page: 1 })}>
            <option value="">All</option>
            {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as UserListParams['status'], page: 1 })}>
            <option value="">All</option>
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <DataTable data={users} columns={columns} loading={loading} emptyMessage="No users found" onRowClick={u => navigate(`/users/${u.id}`)} />
      <div className="card pagination">
        <div className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</div>
        <div className="pagination-btns">
          <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
          <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editUser ? 'Edit User' : 'Create New User'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                {!editUser && (
                  <>
                    <div className="form-group full">
                      <label className="form-label">Email <span className="required">*</span></label>
                      <input type="email" className="form-input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
                    </div>
                    <div className="form-group full">
                      <label className="form-label">Password <span className="required">*</span></label>
                      <input type="password" className="form-input" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required minLength={8} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Full Name <span className="required">*</span></label>
                      <input className="form-input" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Role <span className="required">*</span></label>
                      <select className="form-select" value={form.role} onChange={e => setForm({ ...form, role: e.target.value as UserCreateRequest['role'] })}>
                        {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </div>
                  </>
                )}
                {editUser && (
                  <>
                    <div className="form-group full">
                      <label className="form-label">Email</label>
                      <input className="form-input" value={editUser.email} disabled style={{ background: '#f3f4f6' }} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Full Name <span className="required">*</span></label>
                      <input className="form-input" value={editForm.full_name || ''} onChange={e => setEditForm({ ...editForm, full_name: e.target.value })} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Role <span className="required">*</span></label>
                      <select className="form-select" value={editForm.role || ''} onChange={e => setEditForm({ ...editForm, role: e.target.value as UserUpdateRequest['role'] })}>
                        {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Status</label>
                      <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as UserUpdateRequest['status'] })}>
                        {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  </>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}