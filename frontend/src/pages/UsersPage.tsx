import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_users, create_user, update_user, delete_user, list_teams } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { UserResponse, UserCreateRequest, UserUpdateRequest, UserListParams, TeamResponse } from '../types';
import { USER_ROLE_OPTIONS } from '../types';

export default function UsersPage() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [teams, setTeams] = useState<TeamResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<UserListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState<UserResponse | null>(null);
  const [form, setForm] = useState<UserCreateRequest>({ email: '', first_name: '', last_name: '', role: 'team_member' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadUsers();
    loadTeams();
  }, [filters, page]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await list_users({ ...filters, page, page_size: 20 });
      setUsers(res.items);
      setTotalPages(res.meta.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };

  const loadTeams = async () => {
    try {
      const res = await list_teams({ page_size: 100 });
      setTeams(res.items);
    } catch (e) { console.error(e); }
  };

  const openCreate = () => {
    setEditUser(null);
    setForm({ email: '', first_name: '', last_name: '', role: 'team_member' });
    setShowModal(true);
  };

  const openEdit = (u: UserResponse) => {
    setEditUser(u);
    setForm({ email: u.email, first_name: u.first_name, last_name: u.last_name, role: u.role, avatar_url: u.avatar_url, is_active: u.is_active });
    setShowModal(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editUser) {
        const data: UserUpdateRequest = { first_name: form.first_name, last_name: form.last_name, role: form.role, avatar_url: form.avatar_url, is_active: form.is_active };
        await update_user(editUser.id, data);
        setToast('User updated');
      } else {
        await create_user(form);
        setToast('User created');
      }
      setShowModal(false);
      loadUsers();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };

  const handleDelete = async (u: UserResponse) => {
    if (!window.confirm(`Delete user "${u.full_name}"?`)) return;
    try {
      await delete_user(u.id);
      setToast('User deleted');
      loadUsers();
    } catch (e) { setToast((e as Error).message); }
  };

  const handleToggleActive = async (u: UserResponse) => {
    try {
      await update_user(u.id, { is_active: !u.is_active });
      loadUsers();
    } catch (e) { setToast((e as Error).message); }
  };

  const columns: Column<UserResponse>[] = [
    { key: 'avatar_url', header: '', render: (_, r) => <div className="avatar">{r.first_name[0]}{r.last_name[0]}</div> },
    { key: 'full_name', header: 'Name', render: (_, r) => <span className="user-name">{r.full_name}</span> },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: v => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'is_active', header: 'Status', render: v => <span className={`badge ${v ? 'badge-active' : 'badge-inactive'}`}>{v ? 'Active' : 'Inactive'}</span> },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: '', render: (_, r) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="btn btn-ghost btn-icon" onClick={() => handleToggleActive(r)}>{r.is_active ? '🔒' : '🔓'}</button>
        <button className="btn btn-ghost btn-icon" onClick={() => openEdit(r)}>✏️</button>
        <button className="btn btn-ghost btn-icon" onClick={() => handleDelete(r)}>🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h2 className="page-header-title">Users</h2>
        <button className="btn btn-primary" onClick={openCreate}>+ New User</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input input-sm" placeholder="Search users..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select className="input input-sm" value={filters.role || ''} onChange={e => setFilters({ ...filters, role: e.target.value as UserCreateRequest['role'] || undefined })}>
            <option value="">All Roles</option>
            {USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Team</label>
          <select className="input input-sm" value={filters.team_id || ''} onChange={e => setFilters({ ...filters, team_id: e.target.value || undefined })}>
            <option value="">All Teams</option>
            {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="input input-sm" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => setFilters({ ...filters, is_active: e.target.value === '' ? undefined : e.target.value === 'true' })}>
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable data={users} columns={columns} loading={loading} onRowClick={u => navigate(`/users/${u.id}`)} emptyMessage="No users found." />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editUser ? 'Edit User' : 'Create User'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              {!editUser && (
                <div className="form-group">
                  <label className="form-label">Email <span className="required">*</span></label>
                  <input className="form-input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
                </div>
              )}
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name <span className="required">*</span></label>
                  <input className="form-input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name <span className="required">*</span></label>
                  <input className="form-input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Role <span className="required">*</span></label>
                <select className="form-input" value={form.role} onChange={e => setForm({ ...form, role: e.target.value as UserCreateRequest['role'] })}>
                  {USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Avatar URL</label>
                <input className="form-input" value={form.avatar_url || ''} onChange={e => setForm({ ...form, avatar_url: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast toast-success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}