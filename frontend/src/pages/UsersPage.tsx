import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get_users, create_user, update_user, delete_user } from '../api-client';
import type { UserResponse, UserListParams, UserCreateRequest, UserUpdateRequest } from '../types';
import { STATUS_OPTIONS, ROLE_OPTIONS, SORT_BY_OPTIONS, ORDER_OPTIONS } from '../types';
export default function UsersPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<UserListParams>({
    search: '',
    status: (searchParams.get('status') as UserListParams['status']) || undefined,
    role: undefined,
    sort_by: 'created_at',
    order: 'desc',
    page: 1,
    page_size: 20,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null);
  const [createForm, setCreateForm] = useState<UserCreateRequest>({ email: '', first_name: '', last_name: '', role: 'user', status: 'pending', department: '', phone: '', avatar_url: '' });
  const [editForm, setEditForm] = useState<UserUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadUsers = async (params: UserListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_users(params);
      setUsers(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadUsers(filters);
  }, [filters]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleFilterChange = (key: keyof UserListParams, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value || undefined, page: 1 }));
  };
  const handlePageChange = (page: number) => {
    setFilters((prev) => ({ ...prev, page }));
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_user(createForm);
      showToast('User created successfully', 'success');
      setShowCreateModal(false);
      setCreateForm({ email: '', first_name: '', last_name: '', role: 'user', status: 'pending', department: '', phone: '', avatar_url: '' });
      loadUsers(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!editingUser) return;
    setSubmitting(true);
    try {
      await update_user(editingUser.id, editForm);
      showToast('User updated successfully', 'success');
      setShowEditModal(false);
      setEditingUser(null);
      loadUsers(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (user: UserResponse) => {
    if (!window.confirm(`Are you sure you want to delete ${user.full_name}?`)) return;
    try {
      await delete_user(user.id);
      showToast('User deleted successfully', 'success');
      loadUsers(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEditModal = (user: UserResponse) => {
    setEditingUser(user);
    setEditForm({ first_name: user.first_name, last_name: user.last_name, role: user.role, status: user.status, department: user.department || '', phone: user.phone || '', avatar_url: user.avatar_url || '' });
    setShowEditModal(true);
  };
  const getInitials = (name: string) => name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
  const formatDate = (date: string | null) => date ? new Date(date).toLocaleDateString() : 'Never';
  return (
    <div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="16" height="16"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          Add User
        </button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search by name or email..." defaultValue={filters.search} onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
        </select>
        <select className="filter-select" value={filters.role || ''} onChange={(e) => handleFilterChange('role', e.target.value)}>
          <option value="">All Roles</option>
          {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
        </select>
        <select className="filter-select" value={filters.sort_by || 'created_at'} onChange={(e) => handleFilterChange('sort_by', e.target.value)}>
          {SORT_BY_OPTIONS.map((s) => <option key={s} value={s}>Sort: {s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.order || 'desc'} onChange={(e) => handleFilterChange('order', e.target.value)}>
          {ORDER_OPTIONS.map((o) => <option key={o} value={o}>{o.toUpperCase()}</option>)}
        </select>
      </div>
      <div className="table-container">
        {loading ? (
          <div className="loading"><div className="spinner" />Loading users...</div>
        ) : error ? (
          <div className="empty-state"><p>Error: {error}</p></div>
        ) : users.length === 0 ? (
          <div className="empty-state">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
            <p>No users found.</p>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Avatar</th>
                <th>Full Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Department</th>
                <th>Last Login</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} onClick={() => navigate(`/users/${user.id}`)}>
                  <td onClick={(e) => e.stopPropagation()}>
                    <div className="avatar">
                      {user.avatar_url ? <img src={user.avatar_url} alt={user.full_name} /> : getInitials(user.full_name)}
                    </div>
                  </td>
                  <td>{user.full_name}</td>
                  <td>{user.email}</td>
                  <td><span className={`pill pill-${user.role}`}>{user.role}</span></td>
                  <td><span className={`pill pill-${user.status}`}>{user.status}</span></td>
                  <td>{user.department || '-'}</td>
                  <td>{formatDate(user.last_login)}</td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <div className="actions-cell">
                      <button className="btn-icon" onClick={() => navigate(`/users/${user.id}`)} title="View">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="18" height="18"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                      </button>
                      <button className="btn-icon" onClick={() => openEditModal(user)} title="Edit">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="18" height="18"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                      </button>
                      <button className="btn-icon danger" onClick={() => handleDelete(user)} title="Delete">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="18" height="18"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {!loading && !error && totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Showing {users.length} of {total} users</div>
            <div className="pagination-buttons">
              <button className="pagination-btn" disabled={filters.page === 1} onClick={() => handlePageChange((filters.page || 1) - 1)}>Previous</button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const page = i + 1;
                return (
                  <button key={page} className={`pagination-btn ${filters.page === page ? 'active' : ''}`} onClick={() => handlePageChange(page)}>{page}</button>
                );
              })}
              <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => handlePageChange((filters.page || 1) + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create User</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Email <span className="required">*</span></label>
                <input type="email" className="form-input" value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">First Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={createForm.first_name} onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={createForm.last_name} onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Role <span className="required">*</span></label>
                <select className="form-select" value={createForm.role} onChange={(e) => setCreateForm({ ...createForm, role: e.target.value as UserCreateRequest['role'] })}>
                  {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={createForm.status || 'pending'} onChange={(e) => setCreateForm({ ...createForm, status: e.target.value as UserCreateRequest['status'] })}>
                  {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Department</label>
                <input type="text" className="form-input" value={createForm.department || ''} onChange={(e) => setCreateForm({ ...createForm, department: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input type="text" className="form-input" value={createForm.phone || ''} onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Avatar URL</label>
                <input type="text" className="form-input" value={createForm.avatar_url || ''} onChange={(e) => setCreateForm({ ...createForm, avatar_url: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingUser && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit User</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={editingUser.email} disabled />
              </div>
              <div className="form-group">
                <label className="form-label">First Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={editForm.first_name || ''} onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={editForm.last_name || ''} onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Role <span className="required">*</span></label>
                <select className="form-select" value={editForm.role || ''} onChange={(e) => setEditForm({ ...editForm, role: e.target.value as UserUpdateRequest['role'] })}>
                  {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status <span className="required">*</span></label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as UserUpdateRequest['status'] })}>
                  {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Department</label>
                <input type="text" className="form-input" value={editForm.department || ''} onChange={(e) => setEditForm({ ...editForm, department: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input type="text" className="form-input" value={editForm.phone || ''} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Avatar URL</label>
                <input type="text" className="form-input" value={editForm.avatar_url || ''} onChange={(e) => setEditForm({ ...editForm, avatar_url: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}