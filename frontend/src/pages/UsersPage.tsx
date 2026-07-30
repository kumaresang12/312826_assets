import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_users, create_user } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { UserResponse, UserListParams, UserCreateRequest, Role } from '../types';
import { ROLE_OPTIONS } from '../types';
export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<UserListParams>({ page: 1, page_size: 20 });
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<UserCreateRequest>({ username: '', email: '', password: '', role: 'registration_staff', first_name: '', last_name: '' });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const navigate = useNavigate();
  const loadData = async (params: UserListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_users(params);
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
  useEffect(() => { loadData(filters); }, [filters]);
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setFilters({ ...filters, search: value, page: 1 }); }, 300));
  };
  const handleFilterChange = (key: keyof UserListParams, value: string) => {
    if (key === 'is_active') {
      if (value === '') setFilters({ ...filters, is_active: undefined, page: 1 });
      else setFilters({ ...filters, is_active: value === 'true', page: 1 });
    } else if (key === 'role') {
      setFilters({ ...filters, role: value as Role || undefined, page: 1 });
    } else {
      setFilters({ ...filters, [key]: value || undefined, page: 1 });
    }
  };
  const validateForm = () => {
    const e: Record<string, string> = {};
    if (!form.username || form.username.length < 3) e.username = 'Username required (min 3 chars)';
    if (!form.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Valid email required';
    if (!form.password || form.password.length < 8) e.password = 'Password required (min 8 chars)';
    setFormErrors(e);
    return Object.keys(e).length === 0;
  };
  const handleCreateUser = async () => {
    if (!validateForm()) return;
    setSaving(true);
    try {
      const cleanForm = { ...form };
      if (!cleanForm.first_name) cleanForm.first_name = null;
      if (!cleanForm.last_name) cleanForm.last_name = null;
      await create_user(cleanForm);
      setShowModal(false);
      setForm({ username: '', email: '', password: '', role: 'registration_staff', first_name: '', last_name: '' });
      loadData(filters);
      setToast({ type: 'success', message: 'User created successfully' });
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
      setTimeout(() => setToast(null), 5000);
    } finally {
      setSaving(false);
    }
  };
  const columns: Column<UserResponse>[] = [
    { key: 'username', header: 'Username' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => {
      const r = v as Role;
      const cls = r === 'admin' ? 'pill-purple' : 'pill-green';
      return <span className={`pill ${cls}`}>{r === 'admin' ? 'Admin' : 'Staff'}</span>;
    }},
    { key: 'first_name', header: 'First Name', render: (v) => v || '-' },
    { key: 'last_name', header: 'Last Name', render: (v) => v || '-' },
    { key: 'is_active', header: 'Status', render: (v) => (
      <span className={`pill ${v ? 'pill-green' : 'pill-red'}`}>{v ? 'Active' : 'Inactive'}</span>
    )},
    { key: 'last_login_at', header: 'Last Login', render: (v) => v ? new Date(v as string).toLocaleString() : 'Never' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  return (
    <>
      <div className="topbar">
        <h1 className="page-title">Users</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add User</button>
      </div>
      <div className="content-area">
        <div className="card">
          <div className="filters-bar">
            <div className="filter-group">
              <label>Search</label>
              <input type="text" className="filter-input" placeholder="Username or email..." value={searchInput} onChange={(e) => handleSearchChange(e.target.value)} />
            </div>
            <div className="filter-group">
              <label>Role</label>
              <select className="filter-input" value={filters.role || ''} onChange={(e) => handleFilterChange('role', e.target.value)}>
                <option value="">All</option>
                {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r === 'admin' ? 'Admin' : 'Staff'}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label>Status</label>
              <select className="filter-input" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={(e) => handleFilterChange('is_active', e.target.value)}>
                <option value="">All</option>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>
          </div>
          {loading && <div><span className="loading-spinner"></span> Loading...</div>}
          {error && <div style={{ color: 'var(--color-danger)' }}>{error}</div>}
          {!loading && !error && (
            <>
              <DataTable<UserResponse> data={users} columns={columns} keyExtractor={(r) => r.id} onRowClick={(r) => navigate(`/users/${r.id}`)} />
              <div className="pagination">
                <div className="pagination-info">Showing {users.length} of {total} users</div>
                <div className="pagination-controls">
                  <button className="btn btn-sm btn-outline" disabled={page <= 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
                  <span style={{ padding: '6px 12px' }}>Page {page} of {totalPages}</span>
                  <button className="btn btn-sm btn-outline" disabled={page >= totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
                </div>
              </div>
            </>
          )}
        </div>
        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">Add New User</h3>
                <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
              </div>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Username <span className="required">*</span></label>
                  <input type="text" className={`form-input ${formErrors.username ? 'error' : ''}`} value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
                  {formErrors.username && <div className="form-error">{formErrors.username}</div>}
                </div>
                <div className="form-group">
                  <label className="form-label">Email <span className="required">*</span></label>
                  <input type="email" className={`form-input ${formErrors.email ? 'error' : ''}`} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  {formErrors.email && <div className="form-error">{formErrors.email}</div>}
                </div>
                <div className="form-group">
                  <label className="form-label">Password <span className="required">*</span></label>
                  <input type="password" className={`form-input ${formErrors.password ? 'error' : ''}`} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                  {formErrors.password && <div className="form-error">{formErrors.password}</div>}
                </div>
                <div className="form-group">
                  <label className="form-label">Role <span className="required">*</span></label>
                  <select className="form-input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
                    {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r === 'admin' ? 'Admin' : 'Registration Staff'}</option>)}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input type="text" className="form-input" value={form.first_name || ''} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input type="text" className="form-input" value={form.last_name || ''} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleCreateUser} disabled={saving}>
                  {saving ? <><span className="loading-spinner"></span> Creating...</> : 'Create User'}
                </button>
              </div>
            </div>
          </div>
        )}
        {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      </div>
    </>
  );
}