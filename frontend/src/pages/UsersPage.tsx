import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_users, create_user, update_user, delete_user } from '../api-client';
import type { UserResponse, UserListParams, CreateUserRequest, UpdateUserRequest } from '../types';
import { USER_ROLE_OPTIONS, USER_STATUS_OPTIONS } from '../types';

export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<UserListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserResponse | null>(null);
  const [createForm, setCreateForm] = useState<CreateUserRequest>({
    username: '',
    password: '',
    email: '',
    first_name: '',
    last_name: '',
    role: 'receptionist'
  });
  const [editForm, setEditForm] = useState<UpdateUserRequest>({});
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadUsers();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const response = await get_users(filters);
      setUsers(response.data);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create_user(createForm);
      setShowCreateModal(false);
      setCreateForm({
        username: '',
        password: '',
        email: '',
        first_name: '',
        last_name: '',
        role: 'receptionist'
      });
      setToast('User created successfully');
      loadUsers();
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    
    try {
      await update_user(selectedUser.id, editForm);
      setShowEditModal(false);
      setSelectedUser(null);
      setEditForm({});
      setToast('User updated successfully');
      loadUsers();
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = (user: UserResponse) => {
    setSelectedUser(user);
    setEditForm({
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role,
      department: user.department,
      status: user.status
    });
    setShowEditModal(true);
  };

  const handleDelete = async (user: UserResponse) => {
    if (!window.confirm(`Are you sure you want to deactivate ${user.first_name} ${user.last_name}?`)) {
      return;
    }
    
    try {
      await delete_user(user.id);
      setToast('User deactivated successfully');
      loadUsers();
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const columns: Column<UserResponse>[] = [
    { key: 'username', header: 'Username' },
    {
      key: 'first_name',
      header: 'Full Name',
      render: (_, row) => `${row.first_name} ${row.last_name}`
    },
    {
      key: 'role',
      header: 'Role',
      render: (value) => (
        <span className={`role-badge role-${value}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'department', header: 'Department', render: (value) => String(value || '-') },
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
      key: 'last_login',
      header: 'Last Login',
      render: (value) => value ? new Date(value as string).toLocaleDateString() : 'Never'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button onClick={() => handleEdit(row)} className="btn btn-sm btn-secondary">
            Edit
          </button>
          <button onClick={() => handleDelete(row)} className="btn btn-sm" style={{ background: 'var(--error-color)', color: 'white' }}>
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">System Users</h1>
        <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
          + Add User
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select
            className="form-select"
            value={filters.role || ''}
            onChange={(e) => setFilters({ ...filters, role: e.target.value as 'admin' | 'doctor' | 'nurse' | 'receptionist' || undefined })}
          >
            <option value="">All</option>
            {USER_ROLE_OPTIONS.map(role => (
              <option key={role} value={role}>{role}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as 'active' | 'inactive' || undefined })}
          >
            <option value="">All</option>
            {USER_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <button onClick={loadUsers} className="btn btn-secondary">
          Refresh
        </button>
      </div>

      <DataTable
        data={users}
        columns={columns}
        loading={loading}
        emptyMessage="No users found."
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Create New User</h2>
              <button onClick={() => setShowCreateModal(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Username *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.username}
                      onChange={(e) => setCreateForm({ ...createForm, username: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Password *</label>
                    <input
                      type="password"
                      className="form-input"
                      value={createForm.password}
                      onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                      required
                    />
                  </div>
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
                    <label className="form-label">First Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.first_name}
                      onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.last_name}
                      onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Role *</label>
                    <select
                      className="form-select"
                      value={createForm.role}
                      onChange={(e) => setCreateForm({ ...createForm, role: e.target.value as 'admin' | 'doctor' | 'nurse' | 'receptionist' })}
                      required
                    >
                      {USER_ROLE_OPTIONS.map(role => (
                        <option key={role} value={role}>{role}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Department</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.department || ''}
                      onChange={(e) => setCreateForm({ ...createForm, department: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary">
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

      {showEditModal && selectedUser && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit User</h2>
              <button onClick={() => setShowEditModal(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="form-input"
                      value={editForm.email || ''}
                      onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    />
                  </div>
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
                  <div className="form-group">
                    <label className="form-label">Role</label>
                    <select
                      className="form-select"
                      value={editForm.role || ''}
                      onChange={(e) => setEditForm({ ...editForm, role: e.target.value as 'admin' | 'doctor' | 'nurse' | 'receptionist' })}
                    >
                      {USER_ROLE_OPTIONS.map(role => (
                        <option key={role} value={role}>{role}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Department</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.department || ''}
                      onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={editForm.status || ''}
                      onChange={(e) => setEditForm({ ...editForm, status: e.target.value as 'active' | 'inactive' })}
                    >
                      {USER_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowEditModal(false)} className="btn btn-secondary">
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

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}