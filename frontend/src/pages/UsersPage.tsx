import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_users, create_user, update_user, delete_user } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { UserResponse, UserListParams, UserCreateRequest, UserUpdateRequest, Role, Status } from '../types';
import { ROLE_OPTIONS, STATUS_OPTIONS } from '../types';
export default function UsersPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<UserListParams>({
    search: '',
    role: undefined,
    status: (searchParams.get('status') as Status) || undefined,
    department: '',
    sort_by: 'created_at',
    order: 'desc',
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState<UserResponse | null>(null);
  const [form, setForm] = useState<UserCreateRequest>({
    email: '',
    name: '',
    role: 'user',
    department: '',
    phone: '',
    avatar_url: ''
  });
  const [editForm, setEditForm] = useState<UserUpdateRequest>({
    name: '',
    role: 'user',
    status: 'active',
    department: '',
    phone: '',
    avatar_url: ''
  });
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadUsers = useCallback(async (params: UserListParams) => {
    setLoading(true);
    try {
      const data = await list_users(params);
      setUsers(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadUsers(filters);
  }, [filters, loadUsers]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleSort = (key: keyof UserResponse) => {
    const sortableKeys = ['name', 'email', 'created_at', 'last_login_at'];
    if (!sortableKeys.includes(key as string)) return;
    setFilters((f) => ({
      ...f,
      sort_by: key as UserListParams['sort_by'],
      order: f.sort_by === key && f.order === 'asc' ? 'desc' : 'asc'
    }));
  };
  const handleCreate = async () => {
    try {
      await create_user(form);
      setShowModal(false);
      setForm({ email: '', name: '', role: 'user', department: '', phone: '', avatar_url: '' });
      setToast('User created successfully');
      loadUsers(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editUser) return;
    try {
      await update_user(editUser.id, editForm);
      setEditUser(null);
      setToast('User updated successfully');
      loadUsers(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (user: UserResponse) => {
    if (!window.confirm(`Delete user "${user.name}"?`)) return;
    try {
      await delete_user(user.id);
      setToast('User deleted');
      loadUsers(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (user: UserResponse) => {
    setEditUser(user);
    setEditForm({
      name: user.name,
      role: user.role,
      status: user.status,
      department: user.department || '',
      phone: user.phone || '',
      avatar_url: user.avatar_url || ''
    });
  };
  const getInitials = (name: string) => {
    return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
  };
  const formatDate = (date: string | null) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString();
  };
  const columns: Column<UserResponse>[] = [
    {
      key: 'avatar_url',
      header: '',
      render: (_, row) => (
        <div className="avatar">
          {row.avatar_url ? <img src={row.avatar_url} alt={row.name} /> : getInitials(row.name)}
        </div>
      )
    },
    {
      key: 'name',
      header: 'Name',
      sortable: true,
      render: (_, row) => (
        <span className="link" onClick={() => navigate(`/users/${row.id}`)}>
          {row.name}
        </span>
      )
    },
    { key: 'email', header: 'Email', sortable: true },
    {
      key: 'role',
      header: 'Role',
      render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span>
    },
    { key: 'department', header: 'Department', render: (v) => v || '-' },
    {
      key: 'status',
      header: 'Status',
      render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span>
    },
    {
      key: 'last_login_at',
      header: 'Last Login',
      render: (v) => formatDate(v as string | null)
    },
    {
      key: 'created_at',
      header: 'Created',
      sortable: true,
      render: (v) => formatDate(v as string)
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn-icon" onClick={() => navigate(`/users/${row.id}`)} title="View">👁️</button>
          <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add User</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search name or email..."
          defaultValue={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.role || ''}
          onChange={(e) => setFilters((f) => ({ ...f, role: e.target.value as Role || undefined, page: 1 }))}
        >
          <option value="">All Roles</option>
          {ROLE_OPTIONS.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as Status || undefined, page: 1 }))}
        >
          <option value="">All Status</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <input
          type="text"
          className="filter-input"
          placeholder="Department"
          defaultValue={filters.department}
          onChange={(e) => {
            if (debounceTimer) clearTimeout(debounceTimer);
            const timer = setTimeout(() => {
              setFilters((f) => ({ ...f, department: e.target.value, page: 1 }));
            }, 300);
            setDebounceTimer(timer);
          }}
        />
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : (
          <>
            <DataTable
              data={users}
              columns={columns}
              onSort={handleSort}
              sortBy={filters.sort_by}
              sortOrder={filters.order}
            />
            <div className="pagination">
              <span style={{ marginRight: 'auto', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                {total} total users
              </span>
              <select
                className="filter-select"
                value={filters.page_size}
                onChange={(e) => setFilters((f) => ({ ...f, page_size: Number(e.target.value), page: 1 }))}
              >
                <option value={10}>10 / page</option>
                <option value={20}>20 / page</option>
                <option value={50}>50 / page</option>
              </select>
              <button
                className="pagination-btn"
                disabled={filters.page === 1}
                onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}
              >
                Prev
              </button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  className={`pagination-btn ${filters.page === p ? 'active' : ''}`}
                  onClick={() => setFilters((f) => ({ ...f, page: p }))}
                >
                  {p}
                </button>
              ))}
              <button
                className="pagination-btn"
                disabled={filters.page === totalPages}
                onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}
              >
                Next
              </button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create User</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Role</label>
                <select
                  className="form-select"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
                >
                  {ROLE_OPTIONS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Department</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.department || ''}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.phone || ''}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Avatar URL</label>
                <input
                  type="url"
                  className="form-input"
                  value={form.avatar_url || ''}
                  onChange={(e) => setForm({ ...form, avatar_url: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Save</button>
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
                <label className="form-label required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.name || ''}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Role</label>
                <select
                  className="form-select"
                  value={editForm.role || ''}
                  onChange={(e) => setEditForm({ ...editForm, role: e.target.value as Role })}
                >
                  {ROLE_OPTIONS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select
                  className="form-select"
                  value={editForm.status || ''}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value as Status })}
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Department</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.department || ''}
                  onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.phone || ''}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Avatar URL</label>
                <input
                  type="url"
                  className="form-input"
                  value={editForm.avatar_url || ''}
                  onChange={(e) => setEditForm({ ...editForm, avatar_url: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditUser(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}