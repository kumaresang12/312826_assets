import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_users, create_user, update_user, delete_user } from '../api-client';
import type { UserResponse, UserListParams, UserCreateRequest, UserUpdateRequest } from '../types';
import { ROLE_OPTIONS, STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function UsersPage() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<UserListParams>({ page: 1, page_size: 20, sort_by: 'created_at', order: 'desc' });
  const [searchInput, setSearchInput] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null);
  const [createForm, setCreateForm] = useState<UserCreateRequest>({ email: '', name: '', role: 'user' });
  const [editForm, setEditForm] = useState<UserUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const loadUsers = async (params: UserListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_users(params);
      setUsers(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadUsers(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => {
    setSearchInput(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    setDebounceTimer(setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300));
  };
  const handleSort = (key: keyof UserResponse) => {
    const sortKey = key as UserListParams['sort_by'];
    if (!sortKey || !['name', 'email', 'role', 'status', 'created_at'].includes(sortKey)) return;
    setFilters(f => ({
      ...f,
      sort_by: sortKey,
      order: f.sort_by === sortKey && f.order === 'asc' ? 'desc' : 'asc',
      page: 1,
    }));
  };
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await create_user(createForm);
      setCreateModalOpen(false);
      setCreateForm({ email: '', name: '', role: 'user' });
      setToast({ msg: 'User created successfully', type: 'success' });
      loadUsers(filters);
    } catch (err) { setToast({ msg: (err as Error).message, type: 'error' }); }
    finally { setSubmitting(false); }
  };
  const openEdit = (user: UserResponse) => {
    setEditingUser(user);
    setEditForm({ name: user.name, role: user.role, status: user.status, department: user.department || '', phone: user.phone || '' });
    setEditModalOpen(true);
  };
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setSubmitting(true);
    try {
      await update_user(editingUser.id, editForm);
      setEditModalOpen(false);
      setEditingUser(null);
      setToast({ msg: 'User updated successfully', type: 'success' });
      loadUsers(filters);
    } catch (err) { setToast({ msg: (err as Error).message, type: 'error' }); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (user: UserResponse) => {
    if (!window.confirm(`Delete user "${user.name}"?`)) return;
    try {
      await delete_user(user.id);
      setToast({ msg: 'User deleted', type: 'success' });
      loadUsers(filters);
    } catch (err) { setToast({ msg: (err as Error).message, type: 'error' }); }
  };
  const getInitials = (name: string) => name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  const formatDate = (iso: string | null) => iso ? new Date(iso).toLocaleDateString() : '-';
  const columns: Column<UserResponse>[] = [
    { key: 'name', header: 'Name', sortable: true, render: (_, row) => (
      <div className="user-cell">
        <div className="avatar">{row.avatar_url ? <img src={row.avatar_url} alt="" /> : getInitials(row.name)}</div>
        <div><div style={{ fontWeight: 500 }}>{row.name}</div></div>
      </div>
    )},
    { key: 'email', header: 'Email', sortable: true },
    { key: 'role', header: 'Role', sortable: true, render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', sortable: true, render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'department', header: 'Department', render: (v) => String(v || '-') },
    { key: 'last_login_at', header: 'Last Login', render: (v) => formatDate(v as string | null) },
    { key: 'id', header: 'Actions', sortable: false, render: (_, row) => (
      <div className="row-actions">
        <button className="btn-icon" title="View" onClick={() => navigate(`/users/${row.id}`)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
        </button>
        <button className="btn-icon" title="Edit" onClick={() => openEdit(row)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button className="btn-icon" title="Delete" onClick={() => handleDelete(row)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    )},
  ];
  const pageNumbers = Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
    const start = Math.max(1, Math.min((filters.page || 1) - 2, totalPages - 4));
    return start + i;
  }).filter(n => n >= 1 && n <= totalPages);
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Users</h2>
        <button className="btn btn-primary" onClick={() => setCreateModalOpen(true)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add User
        </button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search by name or email..." value={searchInput} onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.role || ''} onChange={e => setFilters(f => ({ ...f, role: (e.target.value || undefined) as UserListParams['role'], page: 1 }))}>
          <option value="">All Roles</option>
          {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: (e.target.value || undefined) as UserListParams['status'], page: 1 }))}>
          <option value="">All Status</option>
          {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {loading ? <div className="spinner" /> : error ? <div className="card" style={{ color: 'var(--error)' }}>Error: {error}</div> : users.length === 0 ? (
        <div className="card"><div className="empty-state"><div className="empty-icon">👥</div><div className="empty-title">No users found</div><p>Try adjusting your filters</p></div></div>
      ) : (
        <>
          <DataTable data={users} columns={columns} onSort={handleSort} sortBy={filters.sort_by as keyof UserResponse} sortOrder={filters.order} />
          <div className="pagination">
            <div className="pagination-info">Showing {users.length} of {total} users</div>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={(filters.page || 1) <= 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              {pageNumbers.map(n => (
                <button key={n} className={`pagination-btn ${n === (filters.page || 1) ? 'active' : ''}`} onClick={() => setFilters(f => ({ ...f, page: n }))}>{n}</button>
              ))}
              <button className="pagination-btn" disabled={(filters.page || 1) >= totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        </>
      )}
      {createModalOpen && (
        <div className="modal-overlay" onClick={() => setCreateModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Create User</h3><button className="modal-close" onClick={() => setCreateModalOpen(false)}>×</button></div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label">Name <span className="required">*</span></label><input type="text" className="form-input" value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} required /></div>
                <div className="form-group"><label className="form-label">Email <span className="required">*</span></label><input type="email" className="form-input" value={createForm.email} onChange={e => setCreateForm(f => ({ ...f, email: e.target.value }))} required /></div>
                <div className="form-group"><label className="form-label">Role <span className="required">*</span></label><select className="form-select" value={createForm.role} onChange={e => setCreateForm(f => ({ ...f, role: e.target.value as UserCreateRequest['role'] }))} required>{ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Department</label><input type="text" className="form-input" value={createForm.department || ''} onChange={e => setCreateForm(f => ({ ...f, department: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Phone</label><input type="text" className="form-input" value={createForm.phone || ''} onChange={e => setCreateForm(f => ({ ...f, phone: e.target.value }))} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setCreateModalOpen(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button></div>
            </form>
          </div>
        </div>
      )}
      {editModalOpen && editingUser && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit User</h3><button className="modal-close" onClick={() => setEditModalOpen(false)}>×</button></div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label">Name <span className="required">*</span></label><input type="text" className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} required /></div>
                <div className="form-group"><label className="form-label">Role <span className="required">*</span></label><select className="form-select" value={editForm.role || ''} onChange={e => setEditForm(f => ({ ...f, role: e.target.value as UserUpdateRequest['role'] }))} required>{ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Status <span className="required">*</span></label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as UserUpdateRequest['status'] }))} required>{STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Department</label><input type="text" className="form-input" value={editForm.department || ''} onChange={e => setEditForm(f => ({ ...f, department: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Phone</label><input type="text" className="form-input" value={editForm.phone || ''} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}