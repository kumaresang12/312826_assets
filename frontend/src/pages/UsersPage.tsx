import React, { useState, useEffect } from 'react';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { get_users, create_user, update_user, delete_user } from '../api-client';
import type { UserResponse, UserRequest, UserListParams } from '../types';
import { USER_ROLE_OPTIONS, USER_STATUS_OPTIONS } from '../types';

function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null);
  const [form, setForm] = useState<UserRequest>({
    name: '',
    email: '',
    role: 'viewer',
    status: 'active'
  });
  const [filters, setFilters] = useState<UserListParams>({});
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async (filterParams: UserListParams = {}) => {
    try {
      setLoading(true);
      const data = await get_users(filterParams);
      setUsers(data.items);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreate = () => {
    setEditingUser(null);
    setForm({
      name: '',
      email: '',
      role: 'viewer',
      status: 'active'
    });
    setShowModal(true);
  };

  const handleEdit = (user: UserResponse) => {
    setEditingUser(user);
    setForm({
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      avatar_url: user.avatar_url
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingUser) {
        const updated = await update_user(editingUser.id, form);
        setUsers(prev => prev.map(u => u.id === editingUser.id ? updated : u));
        setToast('User updated successfully');
      } else {
        const created = await create_user(form);
        setUsers(prev => [created, ...prev]);
        setToast('User created successfully');
      }
      setShowModal(false);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (user: UserResponse) => {
    if (window.confirm(`Are you sure you want to delete "${user.name}"?`)) {
      try {
        await delete_user(user.id);
        setUsers(prev => prev.filter(u => u.id !== user.id));
        setToast('User deleted successfully');
      } catch (err) {
        setToast((err as Error).message);
      }
    }
  };

  const updateFilters = (newFilters: Partial<UserListParams>) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const columns: Column<UserResponse>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (_, row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {row.avatar_url ? (
            <img src={row.avatar_url} alt={row.name} className="avatar" />
          ) : (
            <div className="avatar">{getInitials(row.name)}</div>
          )}
          <span>{row.name}</span>
        </div>
      )
    },
    { key: 'email', header: 'Email' },
    {
      key: 'role',
      header: 'Role',
      render: (value) => (
        <span className={`pill pill-${value}`}>{String(value)}</span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`pill pill-${value}`}>{String(value)}</span>
      )
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-secondary btn-icon" onClick={() => handleEdit(row)}>
            ✏️
          </button>
          <button className="btn btn-danger btn-icon" onClick={() => handleDelete(row)}>
            🗑️
          </button>
        </div>
      )
    }
  ];

  if (loading) {
    return <div className="loading">Loading users...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-secondary btn-icon" onClick={() => loadData(filters)}>
            ↻
          </button>
          <button className="btn btn-primary" onClick={handleCreate}>
            + Add User
          </button>
        </div>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search users..."
            value={filters.search || ''}
            onChange={(e) => updateFilters({ search: e.target.value || undefined })}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Role</label>
          <select
            className="form-select"
            value={filters.role || ''}
            onChange={(e) => updateFilters({ role: e.target.value as any || undefined })}
          >
            <option value="">All roles</option>
            {USER_ROLE_OPTIONS.map(role => (
              <option key={role} value={role}>{role}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => updateFilters({ status: e.target.value as any || undefined })}
          >
            <option value="">All statuses</option>
            {USER_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable data={users} columns={columns} />

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingUser ? 'Edit User' : 'Create User'}
              </h2>
              <button className="btn btn-secondary btn-icon" onClick={() => setShowModal(false)}>
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={form.name}
                  onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className="form-input"
                  required
                  value={form.email}
                  onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Role *</label>
                <select
                  className="form-select"
                  required
                  value={form.role}
                  onChange={(e) => setForm(prev => ({ ...prev, role: e.target.value as any }))}
                >
                  {USER_ROLE_OPTIONS.map(role => (
                    <option key={role} value={role}>{role}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={form.status}
                  onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as any }))}
                >
                  {USER_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Avatar URL</label>
                <input
                  type="url"
                  className="form-input"
                  value={form.avatar_url || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, avatar_url: e.target.value || null }))}
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingUser ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

export default UsersPage;