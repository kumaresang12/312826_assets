import { useEffect, useState } from 'react';
import { get_users, create_user, update_user, delete_user } from '../api-client';
import { ROLE_OPTIONS } from '../types';
import type { UserResponse, CreateUserRequest, UpdateUserRequest, UserListParams } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<UserListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null);
  const [createForm, setCreateForm] = useState<CreateUserRequest>({ 
    email: '', 
    password: '', 
    first_name: '', 
    last_name: '', 
    role: 'employee', 
    is_active: true 
  });
  const [editForm, setEditForm] = useState<UpdateUserRequest | null>(null);

  useEffect(() => {
    loadData();
  }, [filters]);

  const loadData = async () => {
    try {
      const data = await get_users(filters);
      setUsers(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key: keyof UserListParams, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newUser = await create_user(createForm);
      setUsers(prev => [...prev, newUser]);
      setShowCreateModal(false);
      setCreateForm({ 
        email: '', 
        password: '', 
        first_name: '', 
        last_name: '', 
        role: 'employee', 
        is_active: true 
      });
      setToast('User created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser || !editForm) return;
    try {
      const updated = await update_user(editingUser.id, editForm);
      setUsers(prev => prev.map(user => user.id === updated.id ? updated : user));
      setEditingUser(null);
      setEditForm(null);
      setToast('User updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    try {
      await delete_user(id);
      setUsers(prev => prev.filter(user => user.id !== id));
      setToast('User deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const columns: Column<UserResponse>[] = [
    {
      key: 'full_name',
      header: 'Full Name',
    },
    {
      key: 'email',
      header: 'Email',
    },
    {
      key: 'role',
      header: 'Role',
      render: (value) => <span className={`pill pill-${value}`}>{String(value)}</span>
    },
    {
      key: 'is_active',
      header: 'Active',
      render: (value) => value ? 'Yes' : 'No'
    },
    {
      key: 'last_login',
      header: 'Last Login',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : 'Never'
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div className="action-buttons">
          <button 
            className="icon-btn edit"
            onClick={() => {
              setEditingUser(row);
              setEditForm({
                email: row.email,
                first_name: row.first_name,
                last_name: row.last_name,
                role: row.role,
                is_active: row.is_active
              });
            }}
          >
            ✏️
          </button>
          <button 
            className="icon-btn delete"
            onClick={() => handleDelete(String(value))}
          >
            🗑️
          </button>
        </div>
      )
    }
  ];

  if (loading) return <div className="loading">Loading users...</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <button 
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Add User
        </button>
      </div>

      <div className="filters">
        <h3 className="filters-title">Filters</h3>
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Role</label>
            <select
              className="form-select"
              value={filters.role || ''}
              onChange={(e) => handleFilterChange('role', e.target.value)}
            >
              <option value="">All Roles</option>
              {ROLE_OPTIONS.map(role => (
                <option key={role} value={role}>{role}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Search</label>
            <input
              type="text"
              className="form-input"
              value={filters.search || ''}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              placeholder="Search users..."
            />
          </div>
        </div>
      </div>

      {error && <div className="toast error">{error}</div>}
      {toast && <div className="toast">{toast}</div>}

      <div className="card">
        <DataTable data={users} columns={columns} />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create User</h3>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={createForm.email}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Password *</label>
                  <input
                    type="password"
                    className="form-input"
                    value={createForm.password}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, password: e.target.value }))}
                    required
                    minLength={6}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.first_name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, first_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.last_name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, last_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Role *</label>
                  <select
                    className="form-select"
                    value={createForm.role}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, role: e.target.value as any }))}
                    required
                  >
                    {ROLE_OPTIONS.map(role => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="checkbox-item">
                    <input
                      type="checkbox"
                      checked={createForm.is_active}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, is_active: e.target.checked }))}
                    />
                    Active
                  </label>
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

      {editingUser && editForm && (
        <div className="modal-overlay" onClick={() => setEditingUser(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit User</h3>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={editForm.email || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, email: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.first_name || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, first_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.last_name || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, last_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Role</label>
                  <select
                    className="form-select"
                    value={editForm.role || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, role: e.target.value as any }))}
                  >
                    {ROLE_OPTIONS.map(role => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="checkbox-item">
                    <input
                      type="checkbox"
                      checked={editForm.is_active || false}
                      onChange={(e) => setEditForm(prev => ({ ...prev!, is_active: e.target.checked }))}
                    />
                    Active
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingUser(null)}>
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