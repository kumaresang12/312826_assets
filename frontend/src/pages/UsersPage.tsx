import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_users, create_user, update_user, delete_user } from '../api-client';
import type { User, UserCreate, UserUpdate, UserListParams, UserRole, UserStatus } from '../types';
import { USER_ROLE_OPTIONS, USER_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function UsersPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<UserListParams>({
    search: '',
    role: (searchParams.get('role') as UserRole) || undefined,
    status: (searchParams.get('status') as UserStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [form, setForm] = useState<UserCreate>({ email: '', full_name: '', role: 'user' });
  const [editForm, setEditForm] = useState<UserUpdate>({});
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const loadUsers = async (params: UserListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_users(params);
      setUsers(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadUsers(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_user(form);
      setShowModal(false);
      setForm({ email: '', full_name: '', role: 'user' });
      setToast('User created successfully');
      loadUsers(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdate = async () => {
    if (!editingUser) return;
    setSaving(true);
    try {
      await update_user(editingUser.id, editForm);
      setEditingUser(null);
      setToast('User updated successfully');
      loadUsers(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (user: User) => {
    if (!window.confirm(`Delete user "${user.full_name}"?`)) return;
    try {
      await delete_user(user.id);
      setToast('User deleted successfully');
      loadUsers(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (user: User, newStatus: UserStatus) => {
    try {
      await update_user(user.id, { status: newStatus });
      setStatusDropdown(null);
      loadUsers(filters);
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (user: User) => {
    setEditingUser(user);
    setEditForm({ full_name: user.full_name, role: user.role, status: user.status, avatar_url: user.avatar_url });
  };
  const getRolePill = (role: UserRole) => {
    const classes: Record<UserRole, string> = { admin: 'pill-purple', user: 'pill-blue', viewer: 'pill-gray' };
    return <span className={`pill ${classes[role]}`}>{role}</span>;
  };
  const getStatusPill = (user: User) => {
    const classes: Record<UserStatus, string> = { active: 'pill-green', inactive: 'pill-red', pending: 'pill-yellow' };
    return (
      <div className="status-dropdown">
        <span className={`pill ${classes[user.status]}`} onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === user.id ? null : user.id); }} style={{ cursor: 'pointer' }}>
          {user.status}
        </span>
        {statusDropdown === user.id && (
          <div className="status-dropdown-menu">
            {USER_STATUS_OPTIONS.map((s) => (
              <div key={s} className="status-dropdown-item" onClick={(e) => { e.stopPropagation(); handleStatusChange(user, s); }}>{s}</div>
            ))}
          </div>
        )}
      </div>
    );
  };
  const columns: Column<User>[] = [
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (_, row) => getRolePill(row.role) },
    { key: 'status', header: 'Status', render: (_, row) => getStatusPill(row) },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions" onClick={(e) => e.stopPropagation()}>
          <button className="icon-btn" onClick={() => navigate(`/users/${row.id}`)} title="View">👁️</button>
          <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add User</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search users..." onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.role || ''} onChange={(e) => setFilters((f) => ({ ...f, role: e.target.value as UserRole || undefined, page: 1 }))}>
          <option value="">All Roles</option>
          {USER_ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as UserStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {USER_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading users...</div>
        ) : users.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">👥</div>
            <p>No users found</p>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>Add User</button>
          </div>
        ) : (
          <>
            <DataTable data={users} columns={columns} keyField="id" />
            <div className="pagination">
              <div className="pagination-info">Showing {users.length} of {total} users</div>
              <div className="pagination-btns">
                <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add User</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label required">Full Name</label>
                <input type="text" className="form-input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label required">Role</label>
                <select className="form-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}>
                  {USER_ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Avatar URL</label>
                <input type="url" className="form-input" value={form.avatar_url || ''} onChange={(e) => setForm({ ...form, avatar_url: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !form.email || !form.full_name}>{saving ? 'Saving...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {editingUser && (
        <div className="modal-overlay" onClick={() => setEditingUser(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit User</h2>
              <button className="icon-btn" onClick={() => setEditingUser(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Full Name</label>
                <input type="text" className="form-input" value={editForm.full_name || ''} onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label required">Role</label>
                <select className="form-select" value={editForm.role || ''} onChange={(e) => setEditForm({ ...editForm, role: e.target.value as UserRole })}>
                  {USER_ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as UserStatus })}>
                  {USER_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Avatar URL</label>
                <input type="url" className="form-input" value={editForm.avatar_url || ''} onChange={(e) => setEditForm({ ...editForm, avatar_url: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingUser(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}