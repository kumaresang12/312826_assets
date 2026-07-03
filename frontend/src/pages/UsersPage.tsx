import { useState, useEffect } from 'react';
import { list_users, create_user, update_user, delete_user } from '../api-client';
import { USER_ROLE_OPTIONS } from '../types';
import type { UserResponse, UserCreate, UserUpdate, UserListParams, UserRole } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<UserListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null);
  const [form, setForm] = useState<UserCreate>({ email: '', name: '', role: 'reader', avatar_url: '', bio: '' });
  const [saving, setSaving] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await list_users({ ...filters, page, page_size: 10 });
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
    loadUsers();
  }, [filters, page]);
  const handleSearch = (val: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: val || undefined }));
      setPage(1);
    }, 300);
    setSearchDebounce(t);
  };
  const openCreate = () => {
    setEditingUser(null);
    setForm({ email: '', name: '', role: 'reader', avatar_url: '', bio: '' });
    setModalOpen(true);
  };
  const openEdit = (user: UserResponse) => {
    setEditingUser(user);
    setForm({ email: user.email, name: user.name, role: user.role, avatar_url: user.avatar_url || '', bio: user.bio || '' });
    setModalOpen(true);
  };
  const handleDelete = async (userId: string) => {
    if (!window.confirm('Delete this user?')) return;
    try {
      await delete_user(userId);
      setToast('User deleted');
      loadUsers();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingUser) {
        const updateData: UserUpdate = { name: form.name, role: form.role, avatar_url: form.avatar_url || null, bio: form.bio || null };
        await update_user(editingUser.id, updateData);
        setToast('User updated');
      } else {
        await create_user(form);
        setToast('User created');
      }
      setModalOpen(false);
      loadUsers();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString();
  const getRolePill = (role: string) => {
    const cls = role === 'admin' ? 'pill-red' : role === 'author' ? 'pill-blue' : 'pill-gray';
    return <span className={`pill ${cls}`}>{role}</span>;
  };
  const columns: Column<UserResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => getRolePill(v as string) },
    { key: 'post_count', header: 'Posts' },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(v as string) },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-icon btn-sm" onClick={() => openEdit(row)}>✏️</button>
          <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      ),
    },
  ];
  if (toast) setTimeout(() => setToast(null), 3000);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add User</button>
      </div>
      <div className="filters-bar">
        <input className="search-input" placeholder="Search users..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.role || ''} onChange={e => { setFilters(f => ({ ...f, role: e.target.value as UserRole || undefined })); setPage(1); }}>
          <option value="">All Roles</option>
          {USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading users...</div>
        ) : (
          <>
            <DataTable<UserResponse> data={users} columns={columns} />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="page-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
                <span>Page {page} of {totalPages} ({total} total)</span>
                <button className="page-btn" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingUser ? 'Edit User' : 'Add User'}</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Email <span className="required">*</span></label>
                <input className="form-input" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required disabled={!!editingUser} />
              </div>
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <select className="form-select" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value as UserRole }))}>
                  {USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Avatar URL</label>
                <input className="form-input" value={form.avatar_url || ''} onChange={e => setForm(f => ({ ...f, avatar_url: e.target.value }))} placeholder="https://..." />
              </div>
              <div className="form-group">
                <label className="form-label">Bio</label>
                <textarea className="form-textarea" value={form.bio || ''} onChange={e => setForm(f => ({ ...f, bio: e.target.value }))} rows={3} />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}