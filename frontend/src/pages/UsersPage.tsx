import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_users, create_user, update_user, delete_user } from '../api-client'
import type { UserResponse, CreateUserRequest, UpdateUserRequest, UserListParams } from '../types'
import { ROLE_OPTIONS, USER_STATUS_OPTIONS } from '../types'

function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState<UserResponse | null>(null);
  const [filters, setFilters] = useState<UserListParams>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [form, setForm] = useState<CreateUserRequest>({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    role: 'student',
    phone: '',
    date_of_birth: '',
    address: '',
    emergency_contact: '',
    guardian_id: ''
  });
  const [openSections, setOpenSections] = useState({ filters: true });

  useEffect(() => {
    loadUsers();
  }, [filters]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const data = await get_users(filters);
      setUsers(data.users);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    try {
      const newUser = await create_user(form);
      setUsers([newUser, ...users]);
      setShowModal(false);
      resetForm();
      setToast('User created successfully');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const handleEdit = (user: UserResponse) => {
    setEditUser(user);
    setForm({
      email: user.email,
      password: '',
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role,
      phone: user.phone || '',
      date_of_birth: user.date_of_birth || '',
      address: user.address || '',
      emergency_contact: user.emergency_contact || '',
      guardian_id: user.guardian_id || ''
    });
    setShowModal(true);
  };

  const handleUpdate = async () => {
    if (!editUser) return;
    try {
      const { password, email, role, ...updateData } = form;
      const updatedUser = await update_user(editUser.id, updateData);
      setUsers(users.map(u => u.id === editUser.id ? updatedUser : u));
      setShowModal(false);
      setEditUser(null);
      resetForm();
      setToast('User updated successfully');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    try {
      await delete_user(id);
      setUsers(users.filter(u => u.id !== id));
      setToast('User deleted successfully');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const resetForm = () => {
    setForm({
      email: '',
      password: '',
      first_name: '',
      last_name: '',
      role: 'student',
      phone: '',
      date_of_birth: '',
      address: '',
      emergency_contact: '',
      guardian_id: ''
    });
  };

  const getStatusBadge = (status: string) => {
    const baseClass = 'status-badge';
    switch (status) {
      case 'active': return `${baseClass} status-active`;
      case 'inactive': return `${baseClass} status-inactive`;
      case 'pending_verification': return `${baseClass} status-pending`;
      default: return baseClass;
    }
  };

  const columns: Column<UserResponse>[] = [
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (value) => <span className="font-medium">{String(value)}</span> },
    { key: 'status', header: 'Status', render: (value) => <span className={getStatusBadge(String(value))}>{String(value)}</span> },
    { key: 'phone', header: 'Phone' },
    { key: 'created_at', header: 'Created', render: (value) => new Date(String(value)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="action-btn" onClick={() => handleEdit(row)} title="Edit">
            ✏️
          </button>
          <button className="action-btn" onClick={() => handleDelete(row.id)} title="Delete">
            🗑️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1>Users</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          + Add User
        </button>
      </div>

      <div className="card filters-card">
        <div className="card-header">
          <div className="filters-header" onClick={() => setOpenSections(prev => ({ ...prev, filters: !prev.filters }))}>
            <h3 className="card-title">Filters</h3>
            <span>{openSections.filters ? '−' : '+'}</span>
          </div>
        </div>
        {openSections.filters && (
          <div className="card-content">
            <div className="filters-content">
              <div className="form-group">
                <label className="form-label">Role</label>
                <select
                  className="form-select"
                  value={filters.role || ''}
                  onChange={(e) => setFilters({ ...filters, role: e.target.value as any || undefined })}
                >
                  <option value="">All Roles</option>
                  {ROLE_OPTIONS.map(role => (
                    <option key={role} value={role}>{role}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={filters.status || ''}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
                >
                  <option value="">All Statuses</option>
                  {USER_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <DataTable data={users} columns={columns} loading={loading} emptyMessage="No users found" />
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">{editUser ? 'Edit User' : 'Add User'}</h2>
              <button className="modal-close" onClick={() => { setShowModal(false); setEditUser(null); resetForm(); }}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    className="form-input"
                    type="text"
                    value={form.first_name}
                    onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    className="form-input"
                    type="text"
                    value={form.last_name}
                    onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  className="form-input"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  disabled={!!editUser}
                />
              </div>
              {!editUser && (
                <div className="form-group">
                  <label className="form-label">Password *</label>
                  <input
                    className="form-input"
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                  />
                </div>
              )}
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Role *</label>
                  <select
                    className="form-select"
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value as any })}
                    disabled={!!editUser}
                  >
                    {ROLE_OPTIONS.map(role => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    className="form-input"
                    type="tel"
                    value={form.phone || ''}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input
                  className="form-input"
                  type="date"
                  value={form.date_of_birth || ''}
                  onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <textarea
                  className="form-textarea"
                  value={form.address || ''}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Emergency Contact</label>
                <input
                  className="form-input"
                  type="text"
                  value={form.emergency_contact || ''}
                  onChange={(e) => setForm({ ...form, emergency_contact: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditUser(null); resetForm(); }}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={editUser ? handleUpdate : handleCreate}>
                {editUser ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast success">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}

      {error && (
        <div className="toast error">
          {error}
          <button onClick={() => setError(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </div>
  );
}

export default UsersPage;