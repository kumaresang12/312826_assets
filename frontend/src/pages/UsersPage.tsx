import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_users, list_roles, create_user, update_user, delete_user } from '../api-client';
import DataTable from '../components/DataTable';
import type { UserResponse, RoleResponse, UserListParams, CreateUserRequest, UpdateUserRequest, UserStatus } from '../types';
import { USER_STATUS_OPTIONS } from '../types';
type Column<T> = { key: keyof T; header: string; render?: (value: T[keyof T], row: T) => React.ReactNode; };
export default function UsersPage() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [roles, setRoles] = useState<RoleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<UserListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserResponse | null>(null);
  const [createForm, setCreateForm] = useState<CreateUserRequest>({ email: '', password: '', first_name: '', last_name: '', role_id: '', status: 'pending' });
  const [editForm, setEditForm] = useState<UpdateUserRequest>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadRoles();
  }, []);
  useEffect(() => {
    loadUsers();
  }, [filters]);
  const loadRoles = async () => {
    try {
      const data = await list_roles({ page_size: 100 });
      setRoles(data.items);
    } catch (err) {
      console.error(err);
    }
  };
  const loadUsers = async () => {
    setLoading(true);
    try {
      const data = await list_users(filters);
      setUsers(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setLoading(false);
    }
  };
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };
  const handleCreate = async () => {
    if (!createForm.email || !createForm.password || !createForm.first_name || !createForm.last_name || !createForm.role_id) {
      setToast({ type: 'error', message: 'Please fill all required fields' });
      return;
    }
    setSaving(true);
    try {
      await create_user(createForm);
      setShowCreateModal(false);
      setCreateForm({ email: '', password: '', first_name: '', last_name: '', role_id: '', status: 'pending' });
      loadUsers();
      setToast({ type: 'success', message: 'User created!' });
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setSaving(false);
    }
  };
  const handleEdit = (user: UserResponse) => {
    setSelectedUser(user);
    setEditForm({ email: user.email, first_name: user.first_name, last_name: user.last_name, role_id: user.role_id || '', status: user.status });
    setShowEditModal(true);
  };
  const handleEditSave = async () => {
    if (!selectedUser) return;
    setSaving(true);
    try {
      await update_user(selectedUser.id, editForm);
      setShowEditModal(false);
      loadUsers();
      setToast({ type: 'success', message: 'User updated!' });
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (user: UserResponse) => {
    if (!window.confirm(`Delete user ${user.email}?`)) return;
    try {
      await delete_user(user.id);
      loadUsers();
      setToast({ type: 'success', message: 'User deleted!' });
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    }
  };
  const getStatusPill = (status: UserStatus) => {
    const cls = status === 'active' ? 'pill-success' : status === 'pending' ? 'pill-warning' : status === 'suspended' ? 'pill-error' : 'pill-gray';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const columns: Column<UserResponse>[] = [
    { key: 'email', header: 'Email' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'role_name', header: 'Role', render: v => v || '-' },
    { key: 'status', header: 'Status', render: (_, row) => getStatusPill(row.status) },
    { key: 'email_verified', header: 'Verified', render: v => <span className={`pill ${v ? 'pill-success' : 'pill-orange'}`}>{v ? 'Yes' : 'No'}</span> },
    { key: 'last_login_at', header: 'Last Login', render: v => v ? new Date(v as string).toLocaleString() : '-' },
    { key: 'created_at', header: 'Created', render: v => new Date(v as string).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="btn btn-ghost btn-sm" onClick={() => handleEdit(row)}>✏️</button>
        <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      {toast && <div className={`toast toast-${toast.type}`} onClick={() => setToast(null)}>{toast.message}</div>}
      <div className="page-header">
        <div>
          <h1 className="page-title">Users</h1>
          <p className="page-subtitle">Manage user accounts and permissions</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add User</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="input" placeholder="Search by name or email" onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters(prev => ({ ...prev, status: e.target.value as UserStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {USER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select className="select" value={filters.role_id || ''} onChange={e => setFilters(prev => ({ ...prev, role_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All</option>
            {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Email Verified</label>
          <select className="select" value={filters.email_verified === undefined ? '' : String(filters.email_verified)} onChange={e => setFilters(prev => ({ ...prev, email_verified: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}>
            <option value="">All</option>
            <option value="true">Verified</option>
            <option value="false">Not Verified</option>
          </select>
        </div>
        <div className="filter-group" style={{ marginLeft: 'auto', alignSelf: 'flex-end' }}>
          <button className="btn btn-ghost btn-icon" onClick={loadUsers}>🔄</button>
        </div>
      </div>
      <div className="card">
        <DataTable<UserResponse> data={users} columns={columns} loading={loading} onRowClick={row => navigate(`/users/${row.id}`)} emptyMessage="No users found" />
        {totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Showing {users.length} of {total} users</div>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(prev => ({ ...prev, page: (prev.page || 1) - 1 }))}>Previous</button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => i + 1).map(p => (
                <button key={p} className={`pagination-btn ${filters.page === p ? 'active' : ''}`} onClick={() => setFilters(prev => ({ ...prev, page: p }))}>{p}</button>
              ))}
              <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(prev => ({ ...prev, page: (prev.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create User</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Email<span className="required">*</span></label>
                <input type="email" className="form-input" value={createForm.email} onChange={e => setCreateForm({ ...createForm, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Password<span className="required">*</span></label>
                <input type="password" className="form-input" value={createForm.password} onChange={e => setCreateForm({ ...createForm, password: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">First Name<span className="required">*</span></label>
                <input type="text" className="form-input" value={createForm.first_name} onChange={e => setCreateForm({ ...createForm, first_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name<span className="required">*</span></label>
                <input type="text" className="form-input" value={createForm.last_name} onChange={e => setCreateForm({ ...createForm, last_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Role<span className="required">*</span></label>
                <select className="form-input" value={createForm.role_id} onChange={e => setCreateForm({ ...createForm, role_id: e.target.value })}>
                  <option value="">Select role</option>
                  {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-input" value={createForm.status} onChange={e => setCreateForm({ ...createForm, status: e.target.value as UserStatus })}>
                  {USER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>{saving ? 'Creating...' : 'Create User'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedUser && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit User</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Email<span className="required">*</span></label>
                <input type="email" className="form-input" value={editForm.email || ''} onChange={e => setEditForm({ ...editForm, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">First Name<span className="required">*</span></label>
                <input type="text" className="form-input" value={editForm.first_name || ''} onChange={e => setEditForm({ ...editForm, first_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name<span className="required">*</span></label>
                <input type="text" className="form-input" value={editForm.last_name || ''} onChange={e => setEditForm({ ...editForm, last_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Role<span className="required">*</span></label>
                <select className="form-input" value={editForm.role_id || ''} onChange={e => setEditForm({ ...editForm, role_id: e.target.value })}>
                  <option value="">Select role</option>
                  {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status<span className="required">*</span></label>
                <select className="form-input" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as UserStatus })}>
                  {USER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEditSave} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}