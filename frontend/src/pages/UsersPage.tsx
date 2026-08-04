import React, { useState, useEffect } from 'react'
import { get_users, create_user, update_user, delete_user } from '../api-client'
import type { UserResponse, CreateUserRequest, UpdateUserRequest, UserListParams } from '../types'
import { USER_ROLE_OPTIONS, USER_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<UserListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null);
  const [form, setForm] = useState<CreateUserRequest>({ 
    email: '', 
    password: '', 
    first_name: '', 
    last_name: '', 
    role: 'teacher',
    status: 'active'
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadUsers = async (params: UserListParams = {}) => {
    setLoading(true);
    try {
      const data = await get_users(params);
      setUsers(data.items);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingUser) {
        const { password, ...updateData } = form;
        const updated = await update_user(editingUser.id, updateData);
        setUsers(users.map(u => u.id === updated.id ? updated : u));
        setToast('User updated successfully');
      } else {
        const created = await create_user(form);
        setUsers([...users, created]);
        setToast('User created successfully');
      }
      setShowModal(false);
      setEditingUser(null);
      setForm({ email: '', password: '', first_name: '', last_name: '', role: 'teacher', status: 'active' });
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    try {
      await delete_user(id);
      setUsers(users.filter(u => u.id !== id));
      setToast('User deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openCreateModal = () => {
    setEditingUser(null);
    setForm({ email: '', password: '', first_name: '', last_name: '', role: 'teacher', status: 'active' });
    setShowModal(true);
  };

  const openEditModal = (user: UserResponse) => {
    setEditingUser(user);
    setForm({ 
      email: user.email, 
      password: '', 
      first_name: user.first_name, 
      last_name: user.last_name, 
      role: user.role,
      status: user.status
    });
    setShowModal(true);
  };

  const columns: Column<UserResponse>[] = [
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    {
      key: 'role',
      header: 'Role',
      render: (value) => (
        <span className={`status-badge role-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-badge status-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button onClick={() => openEditModal(row)} className="btn btn-secondary btn-sm">
            Edit
          </button>
          <button onClick={() => handleDelete(row.id)} className="btn btn-danger btn-sm">
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <button onClick={openCreateModal} className="btn btn-primary">
          + Add User
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">User List</h2>
        </div>
        <div className="card-content">
          <div className="filters">
            <div className="form-group">
              <input
                type="text"
                className="form-input"
                placeholder="Search users..."
                value={filters.search || ''}
                onChange={e => setFilters({ ...filters, search: e.target.value })}
              />
            </div>
            <div className="form-group">
              <select
                className="form-select"
                value={filters.role || ''}
                onChange={e => setFilters({ ...filters, role: e.target.value as any || undefined })}
              >
                <option value="">All Roles</option>
                {USER_ROLE_OPTIONS.map(role => (
                  <option key={role} value={role}>{role}</option>
                ))}
              </select>
            </div>
          </div>
          <DataTable
            data={users}
            columns={columns}
            loading={loading}
            emptyMessage="No users found"
          />
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingUser ? 'Edit User' : 'Create User'}
              </h3>
              <button onClick={() => setShowModal(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleSubmit} className="form-grid">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.first_name}
                    onChange={e => setForm({ ...form, first_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.last_name}
                    onChange={e => setForm({ ...form, last_name: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className="form-input"
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
              {!editingUser && (
                <div className="form-group">
                  <label className="form-label">Password *</label>
                  <input
                    type="password"
                    className="form-input"
                    value={form.password}
                    onChange={e => setForm({ ...form, password: e.target.value })}
                    required
                    minLength={6}
                  />
                </div>
              )}
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Role *</label>
                  <select
                    className="form-select"
                    value={form.role}
                    onChange={e => setForm({ ...form, role: e.target.value as any })}
                    required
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
                    onChange={e => setForm({ ...form, status: e.target.value as any })}
                  >
                    {USER_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">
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

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default UsersPage;