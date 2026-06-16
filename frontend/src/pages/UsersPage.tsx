import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_users, get_user, create_user, update_user, delete_user, update_user_status, get_roles } from '../api-client';
import type { UserResponse, UserListParams, CreateUserRequest, UpdateUserRequest, RoleResponse, UpdateStatusType } from '../types';
import { USER_STATUS_OPTIONS, CREATE_USER_STATUS_OPTIONS, UPDATE_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function UsersPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<UserListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [roles, setRoles] = useState<RoleResponse[]>([]);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserResponse | null>(null);
  const [createForm, setCreateForm] = useState<CreateUserRequest>({ email: '', password: '', first_name: '', last_name: '', role_id: '', status: 'pending' });
  const [editForm, setEditForm] = useState<UpdateUserRequest>({ first_name: '', last_name: '', role_id: '', avatar_url: null });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadUsers = useCallback(async (params: UserListParams) => {
    setLoading(true);
    try {
      const data = await get_users(params);
      setUsers(data.items);
      setTotalPages(data.total_pages);
      setTotal(data.total);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setLoading(false);
    }
  }, []);
  const loadRoles = useCallback(async () => {
    try {
      const data = await get_roles({ page_size: 100 });
      setRoles(data.items);
    } catch {
    }
  }, []);
  useEffect(() => {
    loadUsers(filters);
    loadRoles();
  }, [filters, loadUsers, loadRoles]);
  useEffect(() => {
    if (id) {
      const loadUserDetail = async () => {
        try {
          const userData = await get_user(id);
          setSelectedUser(userData);
          setShowDetailModal(true);
        } catch (err) {
          setToast({ type: 'error', message: (err as Error).message });
          navigate('/users');
        }
      };
      loadUserDetail();
    }
  }, [id, navigate]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters({ ...filters, search: value, page: 1 });
    }, 300);
    setSearchDebounce(timeout);
  };
  const validateCreateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!createForm.email) errors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(createForm.email)) errors.email = 'Invalid email format';
    if (!createForm.password) errors.password = 'Password is required';
    else if (createForm.password.length < 8) errors.password = 'Password must be at least 8 characters';
    if (!createForm.first_name) errors.first_name = 'First name is required';
    if (!createForm.last_name) errors.last_name = 'Last name is required';
    if (!createForm.role_id) errors.role_id = 'Role is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };
  const handleCreate = async () => {
    if (!validateCreateForm()) return;
    setSubmitting(true);
    try {
      await create_user(createForm);
      setToast({ type: 'success', message: 'User created successfully' });
      setShowCreateModal(false);
      setCreateForm({ email: '', password: '', first_name: '', last_name: '', role_id: '', status: 'pending' });
      loadUsers(filters);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!selectedUser) return;
    setSubmitting(true);
    try {
      const updated = await update_user(selectedUser.id, editForm);
      setToast({ type: 'success', message: 'User updated successfully' });
      setShowEditModal(false);
      setSelectedUser(updated);
      loadUsers(filters);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (userId: string) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    setDeletingId(userId);
    try {
      await delete_user(userId);
      setToast({ type: 'success', message: 'User deleted successfully' });
      if (showDetailModal) {
        setShowDetailModal(false);
        navigate('/users');
      }
      loadUsers(filters);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setDeletingId(null);
    }
  };
  const handleStatusChange = async (userId: string, status: UpdateStatusType) => {
    try {
      await update_user_status(userId, { status });
      setToast({ type: 'success', message: 'Status updated' });
      loadUsers(filters);
      setStatusDropdown(null);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    }
  };
  const openEditModal = (user: UserResponse) => {
    setSelectedUser(user);
    setEditForm({ first_name: user.first_name, last_name: user.last_name, role_id: user.role?.id || '', avatar_url: user.avatar_url });
    setShowEditModal(true);
    setShowDetailModal(false);
  };
  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString();
  };
  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };
  const columns: Column<UserResponse>[] = [
    {
      key: 'first_name',
      header: 'User',
      render: (_, row) => (
        <div className="user-cell">
          <div className="user-cell-avatar">{getInitials(row.first_name, row.last_name)}</div>
          <div className="user-cell-info">
            <span className="user-cell-name">{row.full_name || `${row.first_name} ${row.last_name}`}</span>
            <span className="user-cell-email">{row.email}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (_, row) => row.role?.name || '—',
    },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <div className="status-dropdown" onClick={(e) => e.stopPropagation()}>
          <span className={`status-badge ${row.status}`} style={{ cursor: 'pointer' }} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>
            {row.status}
          </span>
          {statusDropdown === row.id && (
            <div className="status-dropdown-menu">
              {UPDATE_STATUS_OPTIONS.map((s) => (
                <div key={s} className="status-dropdown-item" onClick={() => handleStatusChange(row.id, s)}>
                  {s}
                </div>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'email_verified',
      header: 'Verified',
      render: (val) => (
        <span className={`verified-badge ${val}`}>
          {val ? (
            <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          )}
        </span>
      ),
    },
    { key: 'last_login_at', header: 'Last Login', render: (val) => formatDate(val as string | null) },
    { key: 'created_at', header: 'Created', render: (val) => formatDate(val as string) },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
          <button className="action-btn" onClick={() => openEditModal(row)} title="Edit">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
          <button className="action-btn danger" onClick={() => handleDelete(row.id)} disabled={deletingId === row.id} title="Delete">
            {deletingId === row.id ? '...' : (
              <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            )}
          </button>
        </div>
      ),
    },
  ];
  return (
    <div onClick={() => setStatusDropdown(null)}>
      {toast && (
        <div className="toast-container">
          <div className={`toast ${toast.type}`}>{toast.message}</div>
        </div>
      )}
      <div className="page-header">
        <div>
          <h1 className="page-title">Users</h1>
          <p className="page-subtitle">{total} users total</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add User
        </button>
      </div>
      <div className="filters-bar">
        <div className="search-input">
          <svg className="search-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input type="text" className="form-input" placeholder="Search users..." onChange={(e) => handleSearch(e.target.value)} />
        </div>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined, page: 1 })}>
          <option value="">All Statuses</option>
          {USER_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select className="filter-select" value={filters.role_id || ''} onChange={(e) => setFilters({ ...filters, role_id: e.target.value || undefined, page: 1 })}>
          <option value="">All Roles</option>
          {roles.map((r) => (
            <option key={r.id} value={r.id}>{r.name}</option>
          ))}
        </select>
      </div>
      <DataTable<UserResponse>
        data={users}
        columns={columns}
        loading={loading}
        onRowClick={(row) => navigate(`/users/${row.id}`)}
        emptyMessage="No users found"
      />
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Page {filters.page} of {totalPages}</span>
          <div className="pagination-controls">
            <button className="pagination-btn" onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })} disabled={(filters.page || 1) <= 1}>Previous</button>
            <button className="pagination-btn" onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })} disabled={(filters.page || 1) >= totalPages}>Next</button>
          </div>
        </div>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create User</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>
                <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input type="text" className={`form-input ${formErrors.first_name ? 'error' : ''}`} value={createForm.first_name} onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })} />
                  {formErrors.first_name && <span className="form-error">{formErrors.first_name}</span>}
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input type="text" className={`form-input ${formErrors.last_name ? 'error' : ''}`} value={createForm.last_name} onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })} />
                  {formErrors.last_name && <span className="form-error">{formErrors.last_name}</span>}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input type="email" className={`form-input ${formErrors.email ? 'error' : ''}`} value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} />
                {formErrors.email && <span className="form-error">{formErrors.email}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Password *</label>
                <input type="password" className={`form-input ${formErrors.password ? 'error' : ''}`} value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} />
                {formErrors.password && <span className="form-error">{formErrors.password}</span>}
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Role *</label>
                  <select className={`filter-select ${formErrors.role_id ? 'error' : ''}`} style={{ width: '100%' }} value={createForm.role_id} onChange={(e) => setCreateForm({ ...createForm, role_id: e.target.value })}>
                    <option value="">Select role</option>
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </select>
                  {formErrors.role_id && <span className="form-error">{formErrors.role_id}</span>}
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="filter-select" style={{ width: '100%' }} value={createForm.status} onChange={(e) => setCreateForm({ ...createForm, status: e.target.value as typeof createForm.status })}>
                    {CREATE_USER_STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>
                {submitting ? 'Creating...' : 'Create User'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedUser && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit User</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>
                <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input type="text" className="form-input" value={editForm.first_name || ''} onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input type="text" className="form-input" value={editForm.last_name || ''} onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <select className="filter-select" style={{ width: '100%' }} value={editForm.role_id || ''} onChange={(e) => setEditForm({ ...editForm, role_id: e.target.value })}>
                  <option value="">Select role</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Avatar URL</label>
                <input type="url" className="form-input" placeholder="https://example.com/avatar.jpg" value={editForm.avatar_url || ''} onChange={(e) => setEditForm({ ...editForm, avatar_url: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showDetailModal && selectedUser && (
        <div className="modal-overlay" onClick={() => { setShowDetailModal(false); navigate('/users'); }}>
          <div className="modal" style={{ maxWidth: 600 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">User Details</h2>
              <button className="modal-close" onClick={() => { setShowDetailModal(false); navigate('/users'); }}>
                <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'flex', gap: 24, marginBottom: 24 }}>
                <div className="user-avatar" style={{ width: 64, height: 64, fontSize: 24 }}>
                  {getInitials(selectedUser.first_name, selectedUser.last_name)}
                </div>
                <div>
                  <h3 style={{ fontSize: 20, fontWeight: 600 }}>{selectedUser.full_name || `${selectedUser.first_name} ${selectedUser.last_name}`}</h3>
                  <p style={{ color: 'var(--text-secondary)' }}>{selectedUser.email}</p>
                </div>
              </div>
              <div className="detail-grid">
                <div className="detail-item">
                  <div className="detail-label">Status</div>
                  <div className="detail-value"><span className={`status-badge ${selectedUser.status}`}>{selectedUser.status}</span></div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Role</div>
                  <div className="detail-value">{selectedUser.role?.name || '—'}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Email Verified</div>
                  <div className="detail-value">{selectedUser.email_verified ? 'Yes' : 'No'}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Last Login</div>
                  <div className="detail-value">{formatDate(selectedUser.last_login_at)}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Created</div>
                  <div className="detail-value">{formatDate(selectedUser.created_at)}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Updated</div>
                  <div className="detail-value">{formatDate(selectedUser.updated_at)}</div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-danger" onClick={() => handleDelete(selectedUser.id)} disabled={deletingId === selectedUser.id}>
                {deletingId === selectedUser.id ? 'Deleting...' : 'Delete'}
              </button>
              <button className="btn btn-secondary" onClick={() => { setShowDetailModal(false); navigate('/users'); }}>Close</button>
              <button className="btn btn-primary" onClick={() => openEditModal(selectedUser)}>Edit</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}