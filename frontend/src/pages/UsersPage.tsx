import React, { useState, useEffect } from 'react';
import { get_users, create_user, update_user, delete_user } from '../api-client';
import DataTable from '../components/DataTable';
import type { UserResponse, UserCreateRequest, UserUpdateRequest, UserListParams } from '../types';
import { USER_ROLE_OPTIONS, SSO_PROVIDER_OPTIONS } from '../types';

export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null);
  const [createForm, setCreateForm] = useState<UserCreateRequest>({
    email: '',
    role: 'student',
    is_active: true,
  });
  const [editForm, setEditForm] = useState<UserUpdateRequest>({});
  const [filters, setFilters] = useState<UserListParams>({});
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadUsers();
  }, [filters]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const response = await get_users(filters);
      setUsers(response.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newUser = await create_user(createForm);
      setUsers([...users, newUser]);
      setShowCreateModal(false);
      setCreateForm({ email: '', role: 'student', is_active: true });
      setToast('User created successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    
    try {
      const updatedUser = await update_user(editingUser.id, editForm);
      setUsers(users.map(u => u.id === updatedUser.id ? updatedUser : u));
      setShowEditModal(false);
      setEditingUser(null);
      setEditForm({});
      setToast('User updated successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleDelete = async (user: UserResponse) => {
    if (!window.confirm(`Delete user ${user.email}?`)) return;
    
    try {
      await delete_user(user.id);
      setUsers(users.filter(u => u.id !== user.id));
      setToast('User deleted successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const openEditModal = (user: UserResponse) => {
    setEditingUser(user);
    setEditForm({
      email: user.email,
      first_name: user.first_name || '',
      last_name: user.last_name || '',
      is_active: user.is_active,
    });
    setShowEditModal(true);
  };

  const columns = [
    { key: 'email' as keyof UserResponse, header: 'Email' },
    {
      key: 'role' as keyof UserResponse,
      header: 'Role',
      render: (value: string) => <span className={`badge badge-${value}`}>{value}</span>,
    },
    { key: 'first_name' as keyof UserResponse, header: 'First Name' },
    { key: 'last_name' as keyof UserResponse, header: 'Last Name' },
    {
      key: 'sso_provider' as keyof UserResponse,
      header: 'SSO Provider',
      render: (value: string | null) => value || 'Local',
    },
    {
      key: 'is_active' as keyof UserResponse,
      header: 'Status',
      render: (value: boolean) => (
        <span className={`badge badge-${value ? 'active' : 'inactive'}`}>
          {value ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    { key: 'last_login' as keyof UserResponse, header: 'Last Login' },
    { key: 'created_at' as keyof UserResponse, header: 'Created' },
    {
      key: 'id' as keyof UserResponse,
      header: 'Actions',
      render: (_: string, row: UserResponse) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row)}>
            Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add User
        </button>
      </div>

      {error && <div className="error">{error}</div>}
      {toast && (
        <div className="toast">
          {toast}
          <button className="modal-close" onClick={() => setToast(null)}>×</button>
        </div>
      )}

      <div className="card">
        <div className="card-body">
          <div className="filters">
            <div className="form-group">
              <label className="form-label">Search</label>
              <input
                type="text"
                className="form-input"
                value={filters.search || ''}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                placeholder="Search users..."
              />
            </div>
            <div className="form-group">
              <label className="form-label">Role</label>
              <select
                className="form-select"
                value={filters.role || ''}
                onChange={(e) => setFilters({ ...filters, role: e.target.value as any })}
              >
                <option value="">All Roles</option>
                {USER_ROLE_OPTIONS.map(role => (
                  <option key={role} value={role}>{role}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">SSO Provider</label>
              <select
                className="form-select"
                value={filters.sso_provider || ''}
                onChange={(e) => setFilters({ ...filters, sso_provider: e.target.value as any })}
              >
                <option value="">All Providers</option>
                {SSO_PROVIDER_OPTIONS.map(provider => (
                  <option key={provider} value={provider}>{provider}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="form-select"
                value={filters.is_active === undefined ? '' : String(filters.is_active)}
                onChange={(e) => setFilters({ ...filters, is_active: e.target.value === '' ? undefined : e.target.value === 'true' })}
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
            emptyMessage="No users found"
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Create User</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form">
                  <div className="form-group">
                    <label className="form-label">Email *</label>
                    <input
                      type="email"
                      className="form-input"
                      value={createForm.email}
                      onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Password</label>
                    <input
                      type="password"
                      className="form-input"
                      value={createForm.password || ''}
                      onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Role *</label>
                    <select
                      className="form-select"
                      value={createForm.role}
                      onChange={(e) => setCreateForm({ ...createForm, role: e.target.value as any })}
                      required
                    >
                      {USER_ROLE_OPTIONS.map(role => (
                        <option key={role} value={role}>{role}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-grid">
                    <div className="form-group">
                      <label className="form-label">First Name</label>
                      <input
                        type="text"
                        className="form-input"
                        value={createForm.first_name || ''}
                        onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Last Name</label>
                      <input
                        type="text"
                        className="form-input"
                        value={createForm.last_name || ''}
                        onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="form-checkbox">
                    <input
                      type="checkbox"
                      checked={createForm.is_active}
                      onChange={(e) => setCreateForm({ ...createForm, is_active: e.target.checked })}
                    />
                    <label>Active</label>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingUser && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit User</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form">
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="form-input"
                      value={editForm.email || ''}
                      onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    />
                  </div>
                  <div className="form-grid">
                    <div className="form-group">
                      <label className="form-label">First Name</label>
                      <input
                        type="text"
                        className="form-input"
                        value={editForm.first_name || ''}
                        onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Last Name</label>
                      <input
                        type="text"
                        className="form-input"
                        value={editForm.last_name || ''}
                        onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="form-checkbox">
                    <input
                      type="checkbox"
                      checked={editForm.is_active}
                      onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })}
                    />
                    <label>Active</label>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}