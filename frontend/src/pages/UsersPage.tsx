import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_users, create_user, update_user, delete_user } from '../api-client';
import type { UserResponse, UserCreateRequest, UserUpdateRequest, UserListParams, Role } from '../types';
import { ROLE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function UsersPage() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<UserListParams>({ search: '', role: undefined, is_active: undefined, page: 1, page_size: 20 });
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [createForm, setCreateForm] = useState<UserCreateRequest>({ email: '', full_name: '', role: 'member', is_active: true });
  const [editForm, setEditForm] = useState<UserUpdateRequest>({});
  const loadUsers = useCallback(async (params: UserListParams) => {
    setLoading(true);
    try {
      const res = await get_users(params);
      setUsers(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { loadUsers(filters); }, [filters, loadUsers]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => { setFilters(f => ({ ...f, search: value, page: 1 })); }, 300);
    setDebounceTimer(timer);
  };
  const handleFilterChange = (key: keyof UserListParams, value: unknown) => {
    setFilters(f => ({ ...f, [key]: value, page: 1 }));
  };
  const handlePageChange = (newPage: number) => {
    setFilters(f => ({ ...f, page: newPage }));
  };
  const handleCreate = async () => {
    try {
      await create_user(createForm);
      setShowCreateModal(false);
      setCreateForm({ email: '', full_name: '', role: 'member', is_active: true });
      setToast('User created successfully');
      loadUsers(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const openEditModal = (user: UserResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingUser(user);
    setEditForm({ email: user.email, full_name: user.full_name, avatar_url: user.avatar_url, role: user.role, is_active: user.is_active });
    setShowEditModal(true);
  };
  const handleEdit = async () => {
    if (!editingUser) return;
    try {
      await update_user(editingUser.id, editForm);
      setShowEditModal(false);
      setEditingUser(null);
      setToast('User updated successfully');
      loadUsers(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    try {
      await delete_user(id);
      setToast('User deleted successfully');
      loadUsers(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<UserResponse>[] = [
    { key: 'avatar_url', header: '', render: (_, row) => (
      <div className="avatar">{row.avatar_url ? <img src={row.avatar_url} alt="" /> : row.full_name?.charAt(0) || '?'}</div>
    )},
    { key: 'full_name', header: 'Name', render: (_, row) => <span style={{ fontWeight: 500 }}>{row.full_name}</span> },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (_, row) => <span className={`pill role-${row.role}`}>{row.role}</span> },
    { key: 'task_count', header: 'Tasks' },
    { key: 'is_active', header: 'Status', render: (_, row) => <span className={`badge ${row.is_active ? 'active' : 'inactive'}`}>{row.is_active ? 'Active' : 'Inactive'}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div style={{ display: 'flex', gap: 4 }} onClick={e => e.stopPropagation()}>
        <button className="btn-icon" onClick={e => openEditModal(row, e)} title="Edit">✏️</button>
        <button className="btn-icon danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Team</h1>
          <p className="page-subtitle">{total} members</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add User</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="input" placeholder="Search users..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select className="select" value={filters.role || ''} onChange={e => handleFilterChange('role', e.target.value as Role || undefined)}>
            <option value="">All roles</option>
            {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div className="filter-group" style={{ alignSelf: 'flex-end' }}>
          <label className="checkbox-wrapper">
            <input type="checkbox" checked={filters.is_active === true} onChange={e => handleFilterChange('is_active', e.target.checked ? true : undefined)} />
            <span>Active only</span>
          </label>
        </div>
      </div>
      <DataTable<UserResponse> data={users} columns={columns} keyField="id" onRowClick={row => navigate(`/users/${row.id}`)} loading={loading} />
      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Page {page} of {totalPages} ({total} items)</div>
          <div className="pagination-controls">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => handlePageChange(page - 1)}>Previous</button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const p = Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
              return <button key={p} className={`pagination-btn ${p === page ? 'active' : ''}`} onClick={() => handlePageChange(p)}>{p}</button>;
            })}
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => handlePageChange(page + 1)}>Next</button>
          </div>
        </div>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add User</h2>
              <button className="btn-icon" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input" value={createForm.email} onChange={e => setCreateForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Full Name</label>
                <input type="text" className="form-input" value={createForm.full_name} onChange={e => setCreateForm(f => ({ ...f, full_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Avatar URL</label>
                <input type="url" className="form-input" value={createForm.avatar_url || ''} onChange={e => setCreateForm(f => ({ ...f, avatar_url: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <select className="form-select" value={createForm.role} onChange={e => setCreateForm(f => ({ ...f, role: e.target.value as Role }))}>
                  {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.email.trim() || !createForm.full_name.trim()}>Create User</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingUser && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit User</h2>
              <button className="btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input" value={editForm.email || ''} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Full Name</label>
                <input type="text" className="form-input" value={editForm.full_name || ''} onChange={e => setEditForm(f => ({ ...f, full_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Avatar URL</label>
                <input type="url" className="form-input" value={editForm.avatar_url || ''} onChange={e => setEditForm(f => ({ ...f, avatar_url: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Role</label>
                  <select className="form-select" value={editForm.role} onChange={e => setEditForm(f => ({ ...f, role: e.target.value as Role }))}>
                    {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div className="form-group" style={{ alignSelf: 'flex-end' }}>
                  <label className="checkbox-wrapper">
                    <input type="checkbox" checked={editForm.is_active ?? true} onChange={e => setEditForm(f => ({ ...f, is_active: e.target.checked }))} />
                    <span>Active</span>
                  </label>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}