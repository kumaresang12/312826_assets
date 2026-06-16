import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_users, get_user, create_user, update_user, delete_user, get_roles } from '../api-client';
import { UserResponse, RoleResponse, CreateUserRequest, UpdateUserRequest, UserListParams, STATUS_OPTIONS, Status } from '../types';
export default function UsersPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [roles, setRoles] = useState<RoleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<UserListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserResponse | null>(null);
  const [detailUser, setDetailUser] = useState<UserResponse | null>(null);
  const [createForm, setCreateForm] = useState<CreateUserRequest>({
    email: '', password: '', first_name: '', last_name: '', role_id: '', status: 'pending'
  });
  const [editForm, setEditForm] = useState<UpdateUserRequest>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (type: string, message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };
  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await get_users(filters);
      setUsers(res.items || []);
      setTotal(res.total || 0);
      setTotalPages(res.total_pages || 0);
    } catch (err) {
      showToast('error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [filters]);
  const loadRoles = useCallback(async () => {
    try {
      const res = await get_roles({ page_size: 100 });
      setRoles(res.items || []);
    } catch {
    }
  }, []);
  useEffect(() => {
    loadUsers();
  }, [loadUsers]);
  useEffect(() => {
    loadRoles();
  }, [loadRoles]);
  useEffect(() => {
    if (id) {
      get_user(id)
        .then((user) => {
          setDetailUser(user);
          setShowDetailModal(true);
        })
        .catch((err) => showToast('error', (err as Error).message));
    }
  }, [id]);
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters({ ...filters, search: value, page: 1 });
    }, 300);
    setSearchDebounce(timeout);
  };
  const handleCreate = async () => {
    setFormError('');
    if (!createForm.email || !createForm.password || !createForm.first_name || !createForm.last_name || !createForm.role_id) {
      setFormError('Please fill in all required fields');
      return;
    }
    setSubmitting(true);
    try {
      await create_user(createForm);
      setShowCreateModal(false);
      setCreateForm({ email: '', password: '', first_name: '', last_name: '', role_id: '', status: 'pending' });
      loadUsers();
      showToast('success', 'User created successfully');
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!selectedUser?.id) return;
    setFormError('');
    setSubmitting(true);
    try {
      await update_user(selectedUser.id, editForm);
      setShowEditModal(false);
      setSelectedUser(null);
      loadUsers();
      showToast('success', 'User updated successfully');
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (user: UserResponse) => {
    if (!user.id) return;
    if (!window.confirm(`Are you sure you want to delete ${user.email}?`)) return;
    try {
      await delete_user(user.id);
      loadUsers();
      showToast('success', 'User deleted successfully');
    } catch (err) {
      showToast('error', (err as Error).message);
    }
  };
  const openEditModal = (user: UserResponse) => {
    setSelectedUser(user);
    setEditForm({
      first_name: user.first_name,
      last_name: user.last_name,
      role_id: user.role_id,
      status: user.status
    });
    setFormError('');
    setShowEditModal(true);
  };
  const getRoleName = (roleId?: string) => {
    const role = roles.find((r) => r.id === roleId);
    return role?.name || 'N/A';
  };
  const columns: Column<UserResponse>[] = [
    { key: 'email', header: 'Email' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    {
      key: 'status', header: 'Status',
      render: (v) => {
        if (v === 'active') return <span className="pill pill-success">Active</span>;
        if (v === 'inactive') return <span className="pill pill-default">Inactive</span>;
        if (v === 'pending') return <span className="pill pill-warning">Pending</span>;
        return <span className="pill pill-default">{String(v)}</span>;
      }
    },
    {
      key: 'role_id', header: 'Role',
      render: (v) => getRoleName(String(v))
    },
    {
      key: 'email_verified', header: 'Verified',
      render: (v) => v ? <span className="badge badge-success">✓</span> : <span className="badge badge-error">✗</span>
    },
    {
      key: 'created_at', header: 'Created',
      render: (v) => v ? new Date(String(v)).toLocaleDateString() : ''
    },
    {
      key: 'id', header: 'Actions',
      render: (_, row) => (
        <div className="table-actions" onClick={(e) => e.stopPropagation()}>
          <button className="btn btn-ghost btn-icon" title="Edit" onClick={() => openEditModal(row)}>✏️</button>
          <button className="btn btn-ghost btn-icon" title="Delete" onClick={() => handleDelete(row)}>🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Users</h1>
          <p className="page-subtitle">Manage user accounts</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setFormError(''); setShowCreateModal(true); }}>+ Add User</button>
      </div>
      {toast && (
        <div className="toast-container">
          <div className={`toast toast-${toast.type}`}>{toast.message}</div>
        </div>
      )}
      <div className="filters-bar">
        <input
          type="text"
          className="form-input filter-input"
          placeholder="Search by name or email..."
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="form-select filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters({ ...filters, status: e.target.value as Status || undefined, page: 1 })}
        >
          <option value="">All Status</option>
          {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
        </select>
        <select
          className="form-select filter-select"
          value={filters.role_id || ''}
          onChange={(e) => setFilters({ ...filters, role_id: e.target.value || undefined, page: 1 })}
        >
          <option value="">All Roles</option>
          {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable<UserResponse>
          data={users}
          columns={columns}
          loading={loading}
          emptyMessage="No users found"
          onRowClick={(row) => navigate(`/users/${row.id}`)}
        />
        {totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">
              Showing {users.length} of {total} users
            </div>
            <div className="pagination-controls">
              <button
                className="btn btn-secondary btn-sm"
                disabled={filters.page === 1}
                onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}
              >
                Previous
              </button>
              <span style={{ padding: '0 12px', fontSize: 14 }}>
                Page {filters.page} of {totalPages}
              </span>
              <button
                className="btn btn-secondary btn-sm"
                disabled={filters.page === totalPages}
                onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create User</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              {formError && <div className="form-error" style={{ marginBottom: 16 }}>{formError}</div>}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.first_name}
                    onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.last_name}
                    onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className="form-input"
                  value={createForm.email}
                  onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Password *</label>
                <input
                  type="password"
                  className="form-input"
                  value={createForm.password}
                  onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Role *</label>
                <select
                  className="form-select"
                  value={createForm.role_id}
                  onChange={(e) => setCreateForm({ ...createForm, role_id: e.target.value })}
                >
                  <option value="">Select role</option>
                  {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={createForm.status}
                  onChange={(e) => setCreateForm({ ...createForm, status: e.target.value as Status })}
                >
                  {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>
                {submitting ? 'Creating...' : 'Create'}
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
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              {formError && <div className="form-error" style={{ marginBottom: 16 }}>{formError}</div>}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.first_name || ''}
                    onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.last_name || ''}
                    onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <select
                  className="form-select"
                  value={editForm.role_id || ''}
                  onChange={(e) => setEditForm({ ...editForm, role_id: e.target.value })}
                >
                  <option value="">Select role</option>
                  {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status || ''}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value as Status })}
                >
                  {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                </select>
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
      {showDetailModal && detailUser && (
        <div className="modal-overlay" onClick={() => { setShowDetailModal(false); navigate('/users'); }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">User Details</h2>
              <button className="modal-close" onClick={() => { setShowDetailModal(false); navigate('/users'); }}>×</button>
            </div>
            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-item">
                  <div className="detail-label">Email</div>
                  <div className="detail-value">{detailUser.email}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Name</div>
                  <div className="detail-value">{detailUser.first_name} {detailUser.last_name}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Status</div>
                  <div className="detail-value">
                    {detailUser.status === 'active' && <span className="pill pill-success">Active</span>}
                    {detailUser.status === 'inactive' && <span className="pill pill-default">Inactive</span>}
                    {detailUser.status === 'pending' && <span className="pill pill-warning">Pending</span>}
                  </div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Role</div>
                  <div className="detail-value">{getRoleName(detailUser.role_id)}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Email Verified</div>
                  <div className="detail-value">
                    {detailUser.email_verified ? <span className="badge badge-success">✓ Verified</span> : <span className="badge badge-error">✗ Not Verified</span>}
                  </div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Created</div>
                  <div className="detail-value">{detailUser.created_at ? new Date(detailUser.created_at).toLocaleString() : 'N/A'}</div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowDetailModal(false); navigate('/users'); }}>Back</button>
              <button className="btn btn-primary" onClick={() => { setShowDetailModal(false); openEditModal(detailUser); }}>Edit</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}