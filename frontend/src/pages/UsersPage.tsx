import { useState, useEffect } from 'react';
import { get_users, create_user, update_user } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { UserResponse, UserCreateRequest, UserUpdateRequest, UserListParams } from '../types';
import { ROLE_OPTIONS } from '../types';
type Role = typeof ROLE_OPTIONS[number];
export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<UserListParams>({ page: 1, page_size: 20, sort_by: 'created_at', order: 'desc' });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState<UserResponse | null>(null);
  const [form, setForm] = useState<UserCreateRequest>({ email: '', password: '', first_name: '', last_name: '', role: 'registration_staff' });
  const [editForm, setEditForm] = useState<UserUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    loadData();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await get_users(filters);
      setUsers(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearch = (val: string) => {
    setSearchInput(val);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: val || undefined, page: 1 }));
    }, 300));
  };
  const handleSort = (key: string) => {
    setFilters(f => ({
      ...f,
      sort_by: key as UserListParams['sort_by'],
      order: f.sort_by === key && f.order === 'asc' ? 'desc' : 'asc'
    }));
  };
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };
  const columns: Column<UserResponse>[] = [
    { key: 'email', header: 'Email' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'role', header: 'Role', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'is_active', header: 'Status', render: v => <span className={`pill pill-${v ? 'active' : 'inactive'}`}>{v ? 'Active' : 'Inactive'}</span> },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell" onClick={e => e.stopPropagation()}>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={() => openEdit(row)}>✏️</button>
        </div>
      )
    }
  ];
  const openCreate = () => {
    setEditUser(null);
    setForm({ email: '', password: '', first_name: '', last_name: '', role: 'registration_staff' });
    setShowModal(true);
  };
  const openEdit = (user: UserResponse) => {
    setEditUser(user);
    setEditForm({
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role,
      is_active: user.is_active,
      must_change_password: user.must_change_password
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editUser) {
        await update_user(editUser.id, editForm);
        setToast('User updated');
      } else {
        await create_user(form);
        setToast('User created');
      }
      setShowModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1>Users</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add User</button>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input
              className="input input-search"
              placeholder="Name or email..."
              value={searchInput}
              onChange={e => handleSearch(e.target.value)}
            />
          </div>
          <div className="filter-group">
            <label className="filter-label">Role</label>
            <select
              className="select"
              value={filters.role ?? ''}
              onChange={e => setFilters(f => ({ ...f, role: e.target.value as Role || undefined, page: 1 }))}
            >
              <option value="">All</option>
              {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="select"
              value={filters.is_active === undefined ? '' : filters.is_active ? 'true' : 'false'}
              onChange={e => setFilters(f => ({ ...f, is_active: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}
            >
              <option value="">All</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>
        </div>
        <DataTable
          data={users}
          columns={columns}
          loading={loading}
          keyExtractor={u => u.id}
          onRowClick={openEdit}
          sortBy={filters.sort_by}
          order={filters.order}
          onSort={handleSort}
        />
        <div className="pagination">
          <div className="pagination-info">
            Showing {users.length} of {total} users
          </div>
          <div className="pagination-buttons">
            <button
              className="btn btn-secondary btn-sm"
              disabled={filters.page === 1}
              onClick={() => setFilters(f => ({ ...f, page: (f.page ?? 1) - 1 }))}
            >Previous</button>
            <span style={{ padding: '0 1rem', fontSize: '0.875rem' }}>Page {filters.page} of {totalPages}</span>
            <button
              className="btn btn-secondary btn-sm"
              disabled={filters.page === totalPages}
              onClick={() => setFilters(f => ({ ...f, page: (f.page ?? 1) + 1 }))}
            >Next</button>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editUser ? 'Edit User' : 'Add New User'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {editUser ? (
                <>
                  <div className="form-group">
                    <label className="form-label">Email <span className="required">*</span></label>
                    <input type="email" className="input form-input" value={editForm.email ?? ''} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">First Name <span className="required">*</span></label>
                      <input className="input form-input" value={editForm.first_name ?? ''} onChange={e => setEditForm(f => ({ ...f, first_name: e.target.value }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Last Name <span className="required">*</span></label>
                      <input className="input form-input" value={editForm.last_name ?? ''} onChange={e => setEditForm(f => ({ ...f, last_name: e.target.value }))} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Role <span className="required">*</span></label>
                    <select className="select form-input" value={editForm.role ?? ''} onChange={e => setEditForm(f => ({ ...f, role: e.target.value as Role }))}>
                      {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <div className="checkbox-group">
                      <input type="checkbox" id="is_active" checked={editForm.is_active ?? true} onChange={e => setEditForm(f => ({ ...f, is_active: e.target.checked }))} />
                      <label htmlFor="is_active">Active</label>
                    </div>
                  </div>
                  <div className="form-group">
                    <div className="checkbox-group">
                      <input type="checkbox" id="must_change_password" checked={editForm.must_change_password ?? false} onChange={e => setEditForm(f => ({ ...f, must_change_password: e.target.checked }))} />
                      <label htmlFor="must_change_password">Must change password on next login</label>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="form-group">
                    <label className="form-label">Email <span className="required">*</span></label>
                    <input type="email" className="input form-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Password <span className="required">*</span></label>
                    <input type="password" className="input form-input" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required minLength={8} />
                    <div className="form-hint">Minimum 8 characters</div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">First Name <span className="required">*</span></label>
                      <input className="input form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Last Name <span className="required">*</span></label>
                      <input className="input form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} required />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Role <span className="required">*</span></label>
                    <select className="select form-input" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value as Role }))}>
                      {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : editUser ? 'Save Changes' : 'Create User'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>{toast}</div>}
    </div>
  );
}