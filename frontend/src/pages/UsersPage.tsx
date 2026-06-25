import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_users, create_user, update_user, delete_user } from '../api-client';
import { ROLE_OPTIONS, STATUS_OPTIONS } from '../types';
import type { UserResponse, UserListParams, UserCreateRequest, UserUpdateRequest, Role, Status } from '../types';
export default function UsersPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<UserListParams>({
    search: '',
    role: (searchParams.get('role') as Role) || undefined,
    status: (searchParams.get('status') as Status) || undefined,
    page: 1,
    page_size: 20,
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState<UserResponse | null>(null);
  const [form, setForm] = useState<UserCreateRequest>({ name: '', email: '', role: 'user' });
  const [editForm, setEditForm] = useState<UserUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const loadUsers = async (params: UserListParams) => {
    setLoading(true);
    try {
      const res = await get_users(params);
      setUsers(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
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
  const handleSearchChange = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: val, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_user(form);
      setToast('User created successfully');
      setShowModal(false);
      setForm({ name: '', email: '', role: 'user' });
      loadUsers(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleUpdate = async () => {
    if (!editUser) return;
    setSubmitting(true);
    try {
      await update_user(editUser.id, editForm);
      setToast('User updated successfully');
      setEditUser(null);
      loadUsers(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (user: UserResponse) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    try {
      await delete_user(user.id);
      setToast('User deleted successfully');
      loadUsers(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (user: UserResponse) => {
    setEditUser(user);
    setEditForm({ name: user.name, role: user.role, status: user.status, department: user.department, phone: user.phone });
  };
  const getRolePill = (role: Role) => {
    const colors: Record<Role, string> = { admin: 'pill-purple', manager: 'pill-blue', user: 'pill-gray', viewer: 'pill-yellow' };
    return <span className={`pill ${colors[role]}`}>{role}</span>;
  };
  const getStatusPill = (status: Status) => {
    const colors: Record<Status, string> = { active: 'pill-green', inactive: 'pill-gray', suspended: 'pill-red' };
    return <span className={`pill ${colors[status]}`}>{status}</span>;
  };
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString() : '-';
  const columns: Column<UserResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => getRolePill(v as Role) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as Status) },
    { key: 'department', header: 'Department', render: (v) => (v as string) || '-' },
    { key: 'last_login_at', header: 'Last Login', render: (v) => formatDate(v as string | null) },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(v as string) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add User</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Name or email..." onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select className="filter-select" value={filters.role || ''} onChange={(e) => setFilters((f) => ({ ...f, role: (e.target.value || undefined) as Role | undefined, page: 1 }))}>
            <option value="">All Roles</option>
            {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value || undefined) as Status | undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable
          data={users}
          columns={columns}
          loading={loading}
          emptyMessage="No users found"
          actions={(user) => (
            <>
              <button className="btn-icon" title="View" onClick={() => navigate(`/users/${user.id}`)}>👁️</button>
              <button className="btn-icon" title="Edit" onClick={() => openEdit(user)}>✏️</button>
              <button className="btn-icon" title="Delete" onClick={() => handleDelete(user)}>🗑️</button>
            </>
          )}
        />
        {totalPages > 0 && (
          <div className="pagination">
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
              <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add User</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input type="text" className="form-input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Role</label>
                <select className="form-select" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as Role }))}>
                  {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Department</label>
                <input type="text" className="form-input" value={form.department || ''} onChange={(e) => setForm((f) => ({ ...f, department: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input type="text" className="form-input" value={form.phone || ''} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !form.name || !form.email}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {editUser && (
        <div className="modal-overlay" onClick={() => setEditUser(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit User</h2>
              <button className="btn-icon" onClick={() => setEditUser(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={editUser.email} disabled />
              </div>
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input type="text" className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Role</label>
                <select className="form-select" value={editForm.role || ''} onChange={(e) => setEditForm((f) => ({ ...f, role: e.target.value as Role }))}>
                  {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value as Status }))}>
                  {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Department</label>
                <input type="text" className="form-input" value={editForm.department || ''} onChange={(e) => setEditForm((f) => ({ ...f, department: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input type="text" className="form-input" value={editForm.phone || ''} onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditUser(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}