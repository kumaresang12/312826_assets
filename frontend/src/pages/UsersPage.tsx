import React, { useState, useEffect } from 'react';
import type { UserResponse, UserRequest, UserListParams } from '../types';
import { get_users, create_user, update_user, delete_user } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { USER_ROLE_OPTIONS } from '../types';

function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [filters, setFilters] = useState<UserListParams>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null);
  const [form, setForm] = useState<UserRequest>({
    name: '',
    email: '',
    role: 'student',
  });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const timer = setTimeout(() => loadData(), 300);
    setDebounce(timer);
    return () => clearTimeout(timer);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_users(filters);
      setUsers(response.users);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditingUser(null);
    setForm({
      name: '',
      email: '',
      role: 'student',
    });
    setShowModal(true);
  };

  const handleEdit = (user: UserResponse) => {
    setEditingUser(user);
    setForm({
      name: user.name,
      email: user.email,
      role: user.role,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingUser) {
        await update_user(editingUser.id, form);
        setToast('User updated successfully');
      } else {
        await create_user(form);
        setToast('User created successfully');
      }
      setShowModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (user: UserResponse) => {
    if (window.confirm(`Are you sure you want to delete "${user.name}"?`)) {
      try {
        await delete_user(user.id);
        setToast('User deleted successfully');
        loadData();
      } catch (e) {
        setToast((e as Error).message);
      }
    }
  };

  const columns: Column<UserResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    {
      key: 'role',
      header: 'Role',
      render: (value) => (
        <span className={`status-pill role-${value}`}>
          {value}
        </span>
      )
    },
    { key: 'created_at', header: 'Created', render: (value) => new Date(value as string).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn-icon" onClick={() => handleEdit(row)} title="Edit">
            ✏️
          </button>
          <button className="btn-icon" onClick={() => handleDelete(row)} title="Delete">
            🗑️
          </button>
        </div>
      )
    },
  ];

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <button className="btn btn-primary" onClick={handleCreate}>
          + Add User
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <input
          type="text"
          placeholder="Search users..."
          className="filter-input"
          value={filters.search || ''}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
        />
        <select
          className="filter-select"
          value={filters.role || ''}
          onChange={(e) => setFilters({ ...filters, role: e.target.value as any })}
        >
          <option value="">All Roles</option>
          {USER_ROLE_OPTIONS.map(role => (
            <option key={role} value={role}>{role}</option>
          ))}
        </select>
      </div>

      <DataTable
        data={users}
        columns={columns}
        loading={loading}
        emptyMessage="No users found"
      />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingUser ? 'Edit User' : 'Create User'}
              </h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className="form-input"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Role *</label>
                <select
                  className="form-select"
                  required
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value as any })}
                >
                  {USER_ROLE_OPTIONS.map(role => (
                    <option key={role} value={role}>{role}</option>
                  ))}
                </select>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : editingUser ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">{toast}</div>
      )}
    </>
  );
}

export default UsersPage;