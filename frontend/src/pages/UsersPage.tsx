import { useState, useEffect, useCallback } from 'react';
import { list_users, create_user, update_user, delete_user } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { UserResponse, UserCreateRequest, UserUpdateRequest, UserListParams } from '../types';
export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null);
  const [filters, setFilters] = useState<UserListParams>({
    search: '',
    is_active: undefined,
    page: 1,
    page_size: 20,
  });
  const [searchInput, setSearchInput] = useState('');
  const [createForm, setCreateForm] = useState<UserCreateRequest>({ name: '', email: '', avatar_url: null });
  const [editForm, setEditForm] = useState<UserUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };
  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await list_users(filters);
      setUsers(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, [filters]);
  useEffect(() => {
    loadUsers();
  }, [loadUsers]);
  useEffect(() => {
    const handler = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: searchInput, page: 1 }));
    }, 300);
    return () => clearTimeout(handler);
  }, [searchInput]);
  const handleFilterChange = (key: keyof UserListParams, value: string) => {
    let parsedValue: boolean | undefined = undefined;
    if (value === 'true') parsedValue = true;
    else if (value === 'false') parsedValue = false;
    setFilters((prev) => ({ ...prev, [key]: key === 'is_active' ? parsedValue : value || undefined, page: 1 }));
  };
  const handlePageChange = (page: number) => {
    setFilters((prev) => ({ ...prev, page }));
  };
  const handleCreate = async () => {
    if (!createForm.name.trim() || !createForm.email.trim()) {
      showToast('Name and email are required', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await create_user(createForm);
      showToast('Team member added successfully', 'success');
      setShowCreateModal(false);
      setCreateForm({ name: '', email: '', avatar_url: null });
      loadUsers();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!editingUser) return;
    setSubmitting(true);
    try {
      await update_user(editingUser.id, editForm);
      showToast('Member updated successfully', 'success');
      setEditingUser(null);
      loadUsers();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to remove this team member?')) return;
    try {
      await delete_user(id);
      showToast('Member removed successfully', 'success');
      loadUsers();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleToggleActive = async (user: UserResponse) => {
    try {
      await update_user(user.id, { is_active: !user.is_active });
      showToast(`Member ${!user.is_active ? 'activated' : 'deactivated'}`, 'success');
      loadUsers();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEditModal = (user: UserResponse) => {
    setEditingUser(user);
    setEditForm({ name: user.name, avatar_url: user.avatar_url, is_active: user.is_active });
  };
  const formatDate = (date: string) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const columns: Column<UserResponse>[] = [
    { key: 'name', header: 'Name', render: (_, row) => (
      <div className="user-cell">
        <div className="avatar">{row.avatar_url ? <img src={row.avatar_url} alt="" /> : row.name.charAt(0).toUpperCase()}</div>
        <div>
          <div style={{ fontWeight: 500 }}>{row.name}</div>
        </div>
      </div>
    )},
    { key: 'email', header: 'Email', render: (v) => <span style={{ color: 'var(--text-secondary)' }}>{String(v)}</span> },
    { key: 'is_active', header: 'Status', render: (_, row) => (
      <span className={`pill ${row.is_active ? 'pill-active' : 'pill-inactive'}`} style={{ cursor: 'pointer' }} onClick={() => handleToggleActive(row)}>
        {row.is_active ? 'Active' : 'Inactive'}
      </span>
    )},
    { key: 'created_at', header: 'Joined', render: (v) => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-ghost btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
        <button className="btn btn-ghost btn-icon" onClick={() => handleDelete(row.id)} title="Remove">🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Team</h1>
          <p className="page-subtitle">Manage your team members</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn btn-secondary" onClick={loadUsers}>🔄 Refresh</button>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Member</button>
        </div>
      </div>
      <div className="filters-bar">
        <div className="search-input">
          <span className="search-icon">🔍</span>
          <input type="text" placeholder="Search by name or email..." value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
        </div>
        <select className="filter-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={(e) => handleFilterChange('is_active', e.target.value)}>
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>
      <div className="card">
        <DataTable data={users} columns={columns} loading={loading} getRowId={(row) => row.id} />
        {!loading && users.length > 0 && (
          <div className="pagination">
            <div className="pagination-info">
              Showing {(filters.page! - 1) * filters.page_size! + 1} to {Math.min(filters.page! * filters.page_size!, total)} of {total}
            </div>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={filters.page === 1} onClick={() => handlePageChange(filters.page! - 1)}>Prev</button>
              {[...Array(Math.min(5, totalPages))].map((_, i) => {
                const page = i + 1;
                return (
                  <button key={page} className={`pagination-btn ${filters.page === page ? 'active' : ''}`} onClick={() => handlePageChange(page)}>
                    {page}
                  </button>
                );
              })}
              {totalPages > 5 && <span style={{ padding: '8px' }}>...</span>}
              <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => handlePageChange(filters.page! + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Team Member</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} placeholder="Enter full name" />
              </div>
              <div className="form-group">
                <label className="form-label">Email <span className="required">*</span></label>
                <input type="email" className="form-input" value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} placeholder="Enter email address" />
              </div>
              <div className="form-group">
                <label className="form-label">Avatar URL</label>
                <input type="url" className="form-input" value={createForm.avatar_url || ''} onChange={(e) => setCreateForm({ ...createForm, avatar_url: e.target.value || null })} placeholder="https://example.com/avatar.jpg" />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Adding...' : 'Add Member'}</button>
            </div>
          </div>
        </div>
      )}
      {editingUser && (
        <div className="modal-overlay" onClick={() => setEditingUser(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Team Member</h2>
              <button className="modal-close" onClick={() => setEditingUser(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Avatar URL</label>
                <input type="url" className="form-input" value={editForm.avatar_url || ''} onChange={(e) => setEditForm({ ...editForm, avatar_url: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={editForm.is_active ?? true} onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })} />
                  <span>Active</span>
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingUser(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className="toast-container">
          <div className={`toast ${toast.type}`}>
            {toast.type === 'success' ? '✓' : '⚠'} {toast.message}
          </div>
        </div>
      )}
    </div>
  );
}