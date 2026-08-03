import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_users, create_user, update_user, delete_user } from '../api-client';
import type { UserResponse, CreateUserRequest, UpdateUserRequest, UserListParams, Role } from '../types';
import { ROLE_OPTIONS } from '../types';

export default function UsersPage() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState<UserResponse | null>(null);
  const [form, setForm] = useState<CreateUserRequest>({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    role: 'Viewer',
    is_active: true
  });
  const [filters, setFilters] = useState<UserListParams>({});
  const [toast, setToast] = useState<string | null>(null);

  const loadUsers = async (params: UserListParams = {}) => {
    try {
      const response = await get_users(params);
      setUsers(response.users);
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
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newUser = await create_user(form);
      setUsers([...users, newUser]);
      setShowModal(false);
      setForm({ email: '', password: '', first_name: '', last_name: '', role: 'Viewer', is_active: true });
      setToast('User created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser) return;

    try {
      const updateData: UpdateUserRequest = {
        email: form.email,
        first_name: form.first_name,
        last_name: form.last_name,
        role: form.role,
        is_active: form.is_active
      };
      const updatedUser = await update_user(editUser.id, updateData);
      setUsers(users.map(u => u.id === editUser.id ? updatedUser : u));
      setShowModal(false);
      setEditUser(null);
      setToast('User updated successfully');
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
    setEditUser(null);
    setForm({ email: '', password: '', first_name: '', last_name: '', role: 'Viewer', is_active: true });
    setShowModal(true);
  };

  const openEditModal = (user: UserResponse) => {
    setEditUser(user);
    setForm({
      email: user.email,
      password: '',
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role,
      is_active: user.is_active
    });
    setShowModal(true);
  };

  const getRoleBadge = (role: Role) => {
    const badgeClass = role === 'Admin' ? 'badge-error' : role === 'Teacher' ? 'badge-info' : 'badge-secondary';
    return <span className={`badge ${badgeClass}`}>{role}</span>;
  };

  const getActiveBadge = (isActive: boolean) => {
    return (
      <span className={`badge ${isActive ? 'badge-success' : 'badge-error'}`}>
        {isActive ? 'Active' : 'Inactive'}
      </span>
    );
  };

  const columns: Column<UserResponse>[] = [
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (value) => getRoleBadge(value as Role) },
    { key: 'is_active', header: 'Status', render: (value) => getActiveBadge(value as boolean) },
    { key: 'created_at', header: 'Created', render: (value) => new Date(value as string).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/users/${row.id}`)}>
            Details
          </button>
          <button className="btn btn-sm btn-primary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>
            Delete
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
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add User
        </button>
      </div>

      <div className="card">
        <div className="card-content">
          <div className="filters">
            <input
              type="text"
              placeholder="Search users..."
              className="filter-input"
              value={filters.search || ''}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              onKeyDown={(e) => e.key === 'Enter' && loadUsers(filters)}
            />
            <select
              className="filter-input"
              value={filters.role || ''}
              onChange={(e) => setFilters({ ...filters, role: e.target.value as Role || undefined })}
            >
              <option value="">All Roles</option>
              {ROLE_OPTIONS.map(role => (
                <option key={role} value={role}>{role}</option>
              ))}
            </select>
          </div>

          <DataTable data={users} columns={columns} />
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">{editUser ? 'Edit User' : 'Create User'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-content">
              <form onSubmit={editUser ? handleEdit : handleCreate}>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    required
                  />
                </div>
                {!editUser && (
                  <div className="form-group">
                    <label className="form-label">Password *</label>
                    <input
                      type="password"
                      className="form-input"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      required
                    />
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.first_name}
                    onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.last_name}
                    onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Role *</label>
                  <select
                    className="form-select"
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
                    required
                  >
                    {ROLE_OPTIONS.map(role => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">
                    <input
                      type="checkbox"
                      className="form-checkbox"
                      checked={form.is_active}
                      onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                    />
                    Active
                  </label>
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {editUser ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}