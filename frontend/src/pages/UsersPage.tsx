import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_users, create_user, update_user } from '../api-client';
import type { UserResponse, UserRequest, UserListParams, UserRole } from '../types';
import { USER_ROLE_OPTIONS } from '../types';

export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null);
  const [filters, setFilters] = useState<UserListParams>({});
  const [form, setForm] = useState<UserRequest>({
    email: '',
    first_name: '',
    last_name: '',
    role: 'employee',
    department: '',
    manager_id: '',
    active: true
  });

  const loadUsers = async (filterParams: UserListParams = {}) => {
    try {
      setLoading(true);
      const data = await get_users(filterParams);
      setUsers(data.users);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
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

  const handleFilterChange = (key: keyof UserListParams, value: string | boolean) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const userData = {
        ...form,
        manager_id: form.manager_id || undefined
      };
      
      if (editingUser) {
        const updated = await update_user(editingUser.id, userData);
        setUsers(prev => prev.map(user => user.id === updated.id ? updated : user));
        setToast('User updated successfully');
      } else {
        const created = await create_user(userData);
        setUsers(prev => [created, ...prev]);
        setToast('User created successfully');
      }
      setShowModal(false);
      setEditingUser(null);
      resetForm();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = (user: UserResponse) => {
    setEditingUser(user);
    setForm({
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role,
      department: user.department,
      manager_id: user.manager_id || '',
      active: user.active
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setForm({
      email: '',
      first_name: '',
      last_name: '',
      role: 'employee',
      department: '',
      manager_id: '',
      active: true
    });
  };

  const openCreateModal = () => {
    resetForm();
    setEditingUser(null);
    setShowModal(true);
  };

  const getRoleBadge = (role: UserRole) => {
    return <span className={`badge badge-${role}`}>{role.replace('_', ' ')}</span>;
  };

  const getActiveStatus = (active: boolean) => {
    return (
      <span style={{ display: 'flex', alignItems: 'center' }}>
        <span className={`status-dot ${active ? 'active' : 'inactive'}`}></span>
        {active ? 'Active' : 'Inactive'}
      </span>
    );
  };

  const managers = users.filter(user => user.role === 'manager' || user.role === 'system_admin');

  const columns: Column<UserResponse>[] = [
    {
      key: 'full_name',
      header: 'Full Name'
    },
    {
      key: 'email',
      header: 'Email'
    },
    {
      key: 'role',
      header: 'Role',
      render: (value) => getRoleBadge(value as UserRole)
    },
    {
      key: 'department',
      header: 'Department'
    },
    {
      key: 'manager_name',
      header: 'Manager',
      render: (value) => String(value || '-')
    },
    {
      key: 'active',
      header: 'Status',
      render: (value) => getActiveStatus(Boolean(value))
    },
    {
      key: 'last_login',
      header: 'Last Login',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : 'Never'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, user) => (
        <div className="actions">
          <button 
            className="icon-btn" 
            onClick={() => handleEdit(user)}
            title="Edit"
          >
            ✏️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">User Management</h1>
        <p className="page-subtitle">Manage user accounts and permissions</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select 
            className="form-select"
            value={filters.role || ''}
            onChange={(e) => handleFilterChange('role', e.target.value)}
          >
            <option value="">All</option>
            {USER_ROLE_OPTIONS.map(role => (
              <option key={role} value={role}>
                {role.replace('_', ' ').charAt(0).toUpperCase() + role.replace('_', ' ').slice(1)}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Department</label>
          <input 
            type="text"
            className="form-input"
            value={filters.department || ''}
            onChange={(e) => handleFilterChange('department', e.target.value)}
            placeholder="Filter by department"
          />
        </div>

        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input 
            type="text"
            className="form-input"
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
            placeholder="Search users..."
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <input 
            type="checkbox"
            id="activeFilter"
            checked={filters.active === true}
            onChange={(e) => handleFilterChange('active', e.target.checked ? true : '')}
          />
          <label htmlFor="activeFilter" className="filter-label">Active Only</label>
        </div>

        <button className="btn btn-primary" onClick={openCreateModal}>
          + New User
        </button>

        <button className="btn btn-secondary" onClick={() => loadUsers(filters)}>
          Refresh
        </button>
      </div>

      <DataTable 
        data={users}
        columns={columns}
        loading={loading}
        emptyMessage="No users found"
      />

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingUser ? 'Edit User' : 'New User'}
              </h2>
              <button className="close-btn" onClick={() => setShowModal(false)}>×</button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input 
                  type="email"
                  className="form-input"
                  value={form.email}
                  onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                  maxLength={255}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input 
                  type="text"
                  className="form-input"
                  value={form.first_name}
                  onChange={(e) => setForm(prev => ({ ...prev, first_name: e.target.value }))}
                  maxLength={100}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input 
                  type="text"
                  className="form-input"
                  value={form.last_name}
                  onChange={(e) => setForm(prev => ({ ...prev, last_name: e.target.value }))}
                  maxLength={100}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Role *</label>
                <select 
                  className="form-select"
                  value={form.role}
                  onChange={(e) => setForm(prev => ({ ...prev, role: e.target.value as UserRole }))}
                  required
                >
                  {USER_ROLE_OPTIONS.map(role => (
                    <option key={role} value={role}>
                      {role.replace('_', ' ').charAt(0).toUpperCase() + role.replace('_', ' ').slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Department *</label>
                <input 
                  type="text"
                  className="form-input"
                  value={form.department}
                  onChange={(e) => setForm(prev => ({ ...prev, department: e.target.value }))}
                  maxLength={100}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Manager</label>
                <select 
                  className="form-select"
                  value={form.manager_id}
                  onChange={(e) => setForm(prev => ({ ...prev, manager_id: e.target.value }))}
                >
                  <option value="">No Manager</option>
                  {managers.map(manager => (
                    <option key={manager.id} value={manager.id}>
                      {manager.full_name}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
                <input 
                  type="checkbox"
                  id="activeCheckbox"
                  checked={form.active}
                  onChange={(e) => setForm(prev => ({ ...prev, active: e.target.checked }))}
                />
                <label htmlFor="activeCheckbox" className="form-label">Active</label>
              </div>

              <div className="form-actions">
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

      {toast && (
        <div className="toast">{toast}</div>
      )}
    </div>
  );
}