import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get_users, create_user, update_user, delete_user } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { UserResponse, UserCreateRequest, UserUpdateRequest, UserListParams } from '../types';
import { ROLE_OPTIONS, USER_STATUS_OPTIONS } from '../types';
export default function UsersPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<UserListParams>({
    search: '',
    role: undefined,
    status: (searchParams.get('status') as UserListParams['status']) || undefined,
    page: 1,
    page_size: 10,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserResponse | null>(null);
  const [createForm, setCreateForm] = useState<UserCreateRequest>({ name: '', email: '', role: 'user' });
  const [editForm, setEditForm] = useState<UserUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadUsers = async (params: UserListParams) => {
    setLoading(true);
    try {
      const res = await get_users(params);
      setUsers(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadUsers(filters);
  }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value, page: 1 }));
    }, 300);
    setDebounce(timeout);
  };
  const handleCreate = async () => {
    if (!createForm.name || !createForm.email) return;
    setSaving(true);
    try {
      await create_user(createForm);
      setShowCreateModal(false);
      setCreateForm({ name: '', email: '', role: 'user' });
      loadUsers(filters);
      showToast('User created successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleEdit = async () => {
    if (!selectedUser) return;
    setSaving(true);
    try {
      await update_user(selectedUser.id, editForm);
      setShowEditModal(false);
      setSelectedUser(null);
      loadUsers(filters);
      showToast('User updated successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (user: UserResponse) => {
    if (!window.confirm(`Are you sure you want to delete ${user.name}?`)) return;
    try {
      await delete_user(user.id);
      loadUsers(filters);
      showToast('User deleted successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEditModal = (user: UserResponse) => {
    setSelectedUser(user);
    setEditForm({
      name: user.name,
      phone: user.phone || '',
      role: user.role,
      status: user.status,
      department: user.department || '',
    });
    setShowEditModal(true);
  };
  const getRolePillClass = (role: string) => {
    switch (role) {
      case 'admin': return 'pill-blue';
      case 'manager': return 'pill-orange';
      default: return 'pill-gray';
    }
  };
  const getStatusPillClass = (status: string) => {
    switch (status) {
      case 'active': return 'pill-green';
      case 'inactive': return 'pill-gray';
      case 'suspended': return 'pill-red';
      default: return 'pill-gray';
    }
  };
  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const columns: Column<UserResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => <span className={`pill ${getRolePillClass(String(v))}`}>{String(v)}</span> },
    { key: 'department', header: 'Department', render: (v) => String(v || '-') },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getStatusPillClass(String(v))}`}>{String(v)}</span> },
    { key: 'created_at', header: 'Created At', render: (v) => formatDate(String(v)) },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions" onClick={(e) => e.stopPropagation()}>
          <button className="action-btn view" title="View" onClick={() => navigate(`/users/${row.id}`)}>👁</button>
          <button className="action-btn edit" title="Edit" onClick={() => openEditModal(row)}>✏️</button>
          <button className="action-btn delete" title="Delete" onClick={() => handleDelete(row)}>🗑</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Users ({total})</h3>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add User</button>
        </div>
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input
              type="text"
              className="filter-input"
              placeholder="Name or email..."
              onChange={(e) => handleSearchChange(e.target.value)}
            />
          </div>
          <div className="filter-group">
            <label className="filter-label">Role</label>
            <select
              className="filter-select"
              value={filters.role || ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, role: e.target.value as UserListParams['role'] || undefined, page: 1 }))}
            >
              <option value="">All Roles</option>
              {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="filter-select"
              value={filters.status || ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value as UserListParams['status'] || undefined, page: 1 }))}
            >
              <option value="">All Statuses</option>
              {USER_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <DataTable<UserResponse> data={users} columns={columns} loading={loading} emptyMessage="No users found" />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <div className="pagination-controls">
              <button
                className="btn btn-secondary btn-sm"
                disabled={page <= 1}
                onClick={() => setFilters((prev) => ({ ...prev, page: page - 1 }))}
              >
                Previous
              </button>
              <button
                className="btn btn-secondary btn-sm"
                disabled={page >= totalPages}
                onClick={() => setFilters((prev) => ({ ...prev, page: page + 1 }))}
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
              <h3 className="modal-title">Create User</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.name}
                  onChange={(e) => setCreateForm((prev) => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={createForm.email}
                  onChange={(e) => setCreateForm((prev) => ({ ...prev, email: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.phone || ''}
                  onChange={(e) => setCreateForm((prev) => ({ ...prev, phone: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Role</label>
                <select
                  className="form-select"
                  value={createForm.role}
                  onChange={(e) => setCreateForm((prev) => ({ ...prev, role: e.target.value as UserCreateRequest['role'] }))}
                >
                  {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Department</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.department || ''}
                  onChange={(e) => setCreateForm((prev) => ({ ...prev, department: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>
                {saving ? 'Creating...' : 'Create User'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedUser && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit User</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.name || ''}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.phone || ''}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, phone: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Role</label>
                <select
                  className="form-select"
                  value={editForm.role || ''}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, role: e.target.value as UserUpdateRequest['role'] }))}
                >
                  {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select
                  className="form-select"
                  value={editForm.status || ''}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, status: e.target.value as UserUpdateRequest['status'] }))}
                >
                  {USER_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Department</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.department || ''}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, department: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}