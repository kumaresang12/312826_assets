import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_users, create_user, update_user, delete_user } from '../api-client';
import type { UserResponse, UserListParams, UserCreate, UserUpdate, Role } from '../types';
import { ROLE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function UsersPage() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<UserListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState<UserResponse | null>(null);
  const [form, setForm] = useState<UserCreate>({ email: '', full_name: '', role: 'member', is_active: true });
  const [editForm, setEditForm] = useState<UserUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = useCallback(async (params: UserListParams, pageNum: number) => {
    setLoading(true);
    try {
      const res = await list_users({ ...params, page: pageNum, page_size: 20 });
      setUsers(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { loadData(filters, 1); }, [filters, loadData]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: value || undefined })), 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_user(form);
      setShowModal(false);
      setForm({ email: '', full_name: '', role: 'member', is_active: true });
      loadData(filters, 1);
      setToast('User created');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleUpdate = async () => {
    if (!editUser) return;
    setSaving(true);
    try {
      const updated = await update_user(editUser.id, editForm);
      setUsers(prev => prev.map(u => u.id === editUser.id ? updated : u));
      setEditUser(null);
      setToast('User updated');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (user: UserResponse) => {
    if (!window.confirm(`Delete user ${user.full_name}?`)) return;
    try {
      await delete_user(user.id);
      setUsers(prev => prev.filter(u => u.id !== user.id));
      setToast('User deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (user: UserResponse) => {
    setEditUser(user);
    setEditForm({ full_name: user.full_name, role: user.role, is_active: user.is_active });
  };
  const getRoleClass = (role: Role) => {
    const map: Record<Role, string> = { admin: 'pill-purple', manager: 'pill-blue', member: 'pill-gray' };
    return map[role];
  };
  const columns: Column<UserResponse>[] = [
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (_, row) => (
      <span className={`pill ${getRoleClass(row.role)}`}>{row.role}</span>
    )},
    { key: 'is_active', header: 'Status', render: (_, row) => (
      <span className={`pill ${row.is_active ? 'pill-green' : 'pill-gray'}`}>
        {row.is_active ? 'Active' : 'Inactive'}
      </span>
    )},
    { key: 'task_count', header: 'Tasks' },
    { key: 'created_at', header: 'Created', render: v => new Date(v as string).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div style={{ display: 'flex', gap: '0.5rem' }} onClick={e => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add User</button>
      </div>
      <div className="filters-bar">
        <input
          className="filter-input"
          placeholder="Search users..."
          defaultValue={filters.search}
          onChange={e => handleSearch(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.role || ''}
          onChange={e => setFilters(f => ({ ...f, role: e.target.value as Role || undefined }))}
        >
          <option value="">All Roles</option>
          {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        <label className="filter-checkbox">
          <input
            type="checkbox"
            checked={filters.is_active === true}
            onChange={e => setFilters(f => ({ ...f, is_active: e.target.checked ? true : undefined }))}
          />
          Active only
        </label>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading users...</div>
        ) : users.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">No users found</div>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>Create User</button>
          </div>
        ) : (
          <>
            <DataTable
              data={users}
              columns={columns}
              keyField="id"
              onRowClick={row => navigate(`/tasks?assignee_id=${row.id}`)}
            />
            <div className="pagination">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => loadData(filters, page - 1)}>Previous</button>
              <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => loadData(filters, page + 1)}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create User</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Email *</label>
              <input
                className="form-input"
                type="email"
                value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input
                className="form-input"
                value={form.full_name}
                onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Role</label>
              <select
                className="form-select"
                value={form.role}
                onChange={e => setForm(f => ({ ...f, role: e.target.value as Role }))}
              >
                {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="filter-checkbox">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))}
                />
                Active
              </label>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !form.email || !form.full_name}>
                {saving ? 'Creating...' : 'Create User'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editUser && (
        <div className="modal-overlay" onClick={() => setEditUser(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit User</h3>
              <button className="modal-close" onClick={() => setEditUser(null)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input
                className="form-input"
                value={editForm.full_name || ''}
                onChange={e => setEditForm(f => ({ ...f, full_name: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Role</label>
              <select
                className="form-select"
                value={editForm.role || 'member'}
                onChange={e => setEditForm(f => ({ ...f, role: e.target.value as Role }))}
              >
                {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="filter-checkbox">
                <input
                  type="checkbox"
                  checked={editForm.is_active ?? true}
                  onChange={e => setEditForm(f => ({ ...f, is_active: e.target.checked }))}
                />
                Active
              </label>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setEditUser(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving || !editForm.full_name}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}