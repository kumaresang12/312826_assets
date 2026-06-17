import { useState, useEffect } from 'react';
import { list_users, create_user, update_user, delete_user } from '../api-client';
import type { UserResponse, UserCreateRequest, UserUpdateRequest, UserListParams } from '../types';
import { USER_ROLE_OPTIONS, USER_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<UserListParams>({});
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null);
  const [form, setForm] = useState<UserCreateRequest>({ email: '', first_name: '', last_name: '', role: 'teacher' });
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  useEffect(() => {
    loadUsers();
  }, [filters, page]);
  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await list_users({ ...filters, page });
      setUsers(res.items);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(f => ({ ...f, search: value }));
      setPage(1);
    }, 300);
    setSearchDebounce(timeout);
  };
  const handleCreate = async () => {
    try {
      await create_user(form);
      setModalOpen(false);
      setForm({ email: '', first_name: '', last_name: '', role: 'teacher' });
      setToast('User created successfully');
      loadUsers();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editingUser) return;
    try {
      const updateData: UserUpdateRequest = {
        first_name: form.first_name,
        last_name: form.last_name,
        role: form.role,
        phone: form.phone,
      };
      await update_user(editingUser.id, updateData);
      setEditingUser(null);
      setModalOpen(false);
      setToast('User updated successfully');
      loadUsers();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (user: UserResponse) => {
    if (!window.confirm(`Delete user ${user.first_name} ${user.last_name}?`)) return;
    try {
      await delete_user(user.id);
      setToast('User deleted');
      loadUsers();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openCreate = () => {
    setEditingUser(null);
    setForm({ email: '', first_name: '', last_name: '', role: 'teacher' });
    setModalOpen(true);
  };
  const openEdit = (user: UserResponse) => {
    setEditingUser(user);
    setForm({ email: user.email, first_name: user.first_name, last_name: user.last_name, role: user.role, phone: user.phone });
    setModalOpen(true);
  };
  const columns: Column<UserResponse>[] = [
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => {
      const roleColors: Record<string, string> = { teacher: 'pill-blue', administrator: 'pill-purple', principal: 'pill-orange' };
      return <span className={`pill ${roleColors[v as string] || 'pill-gray'}`}>{String(v)}</span>;
    }},
    { key: 'status', header: 'Status', render: (v) => (
      <span className={`pill ${v === 'active' ? 'pill-green' : 'pill-gray'}`}>{String(v)}</span>
    )},
  ];
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add User</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" placeholder="Search by name or email" onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select value={filters.role || ''} onChange={e => { setFilters(f => ({ ...f, role: e.target.value as UserListParams['role'] || undefined })); setPage(1); }}>
            <option value="">All Roles</option>
            {USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select value={filters.status || ''} onChange={e => { setFilters(f => ({ ...f, status: e.target.value as UserListParams['status'] || undefined })); setPage(1); }}>
            <option value="">All Statuses</option>
            {USER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div style={{ color: 'var(--danger)' }}>{error}</div> : (
          <>
            <DataTable<UserResponse> data={users} columns={columns} actions={(user) => (
              <>
                <button className="icon-btn" onClick={() => openEdit(user)} title="Edit">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" width="18" height="18"><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" /></svg>
                </button>
                <button className="icon-btn danger" onClick={() => handleDelete(user)} title="Delete">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" width="18" height="18"><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
                </button>
              </>
            )} />
            <div className="pagination">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <span className="pagination-info">Page {page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingUser ? 'Edit User' : 'Add User'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="form-group">
              <label>Email *</label>
              <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} disabled={!!editingUser} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>First Name *</label>
                <input type="text" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Last Name *</label>
                <input type="text" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Role *</label>
                <select value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value as UserCreateRequest['role'] }))}>
                  {USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Phone</label>
                <input type="text" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value || null }))} />
              </div>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingUser ? handleUpdate : handleCreate}>{editingUser ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}