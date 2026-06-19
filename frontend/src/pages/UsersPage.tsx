import { useEffect, useState } from 'react';
import { list_users, create_user, update_user, delete_user } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { UserResponse, UserCreateRequest, UserUpdateRequest, UserListParams, Role, UserStatus } from '../types';
import { ROLE_OPTIONS, USER_STATUS_OPTIONS } from '../types';

export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<UserListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState<UserResponse | null>(null);
  const [form, setForm] = useState<UserCreateRequest>({ email: '', password: '', first_name: '', last_name: '', role: 'student' });
  const [editForm, setEditForm] = useState<UserUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: UserListParams) => {
    setLoading(true);
    try {
      const res = await list_users(params);
      setUsers(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await create_user(form);
      setToast('User created successfully');
      setShowModal(false);
      setForm({ email: '', password: '', first_name: '', last_name: '', role: 'student' });
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser) return;
    setSubmitting(true);
    try {
      await update_user(editUser.id, editForm);
      setToast('User updated successfully');
      setEditUser(null);
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    try {
      await delete_user(id);
      setToast('User deleted successfully');
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEdit = (user: UserResponse) => {
    setEditUser(user);
    setEditForm({ first_name: user.first_name, last_name: user.last_name, status: user.status, department: user.department });
  };

  const getRolePill = (role: Role) => {
    const cls = role === 'student' ? 'pill-blue' : role === 'teacher' ? 'pill-green' : 'pill-purple';
    return <span className={`pill ${cls}`}>{role}</span>;
  };

  const getStatusPill = (status: UserStatus) => {
    return <span className={`pill ${status === 'active' ? 'pill-green' : 'pill-gray'}`}>{status}</span>;
  };

  const columns: Column<UserResponse>[] = [
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: v => getRolePill(v as Role) },
    { key: 'status', header: 'Status', render: v => getStatusPill(v as UserStatus) },
    { key: 'department', header: 'Department', render: v => v || '-' },
    { key: 'has_face_registered', header: 'Face Registered', render: v => v ? '✅' : '❌' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell">
          <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New User</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search users..."
            onChange={e => handleSearch(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select
            className="filter-select"
            value={filters.role || ''}
            onChange={e => setFilters(f => ({ ...f, role: (e.target.value as Role) || undefined, page: 1 }))}
          >
            <option value="">All</option>
            {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={e => setFilters(f => ({ ...f, status: (e.target.value as UserStatus) || undefined, page: 1 }))}
          >
            <option value="">All</option>
            {USER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <DataTable data={users} columns={columns} loading={loading} emptyMessage="No users found." />
      <div className="pagination">
        <span className="pagination-info">Showing {users.length} of {total} users</span>
        <div className="pagination-controls">
          <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
          <span style={{ padding: '0 0.5rem', fontSize: '0.875rem' }}>Page {filters.page} of {totalPages}</span>
          <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create User</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Email <span className="required">*</span></label>
                  <input type="email" className="form-input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Password <span className="required">*</span></label>
                  <input type="password" className="form-input" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required minLength={8} />
                </div>
                <div className="form-group">
                  <label className="form-label">First Name <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Role <span className="required">*</span></label>
                  <select className="form-select" value={form.role} onChange={e => setForm({ ...form, role: e.target.value as Role })} required>
                    {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                {form.role === 'student' && (
                  <div className="form-group">
                    <label className="form-label">Student ID</label>
                    <input type="text" className="form-input" value={form.student_id || ''} onChange={e => setForm({ ...form, student_id: e.target.value || null })} />
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <input type="text" className="form-input" value={form.department || ''} onChange={e => setForm({ ...form, department: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {editUser && (
        <div className="modal-overlay" onClick={() => setEditUser(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit User</h2>
              <button className="modal-close" onClick={() => setEditUser(null)}>&times;</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input type="text" className="form-input" value={editForm.first_name || ''} onChange={e => setEditForm({ ...editForm, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input type="text" className="form-input" value={editForm.last_name || ''} onChange={e => setEditForm({ ...editForm, last_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as UserStatus })}>
                    {USER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <input type="text" className="form-input" value={editForm.department || ''} onChange={e => setEditForm({ ...editForm, department: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditUser(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}