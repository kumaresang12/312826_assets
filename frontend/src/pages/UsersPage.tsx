import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_users, create_user, update_user } from '../api-client';
import type { UserResponse, CreateUserRequest, UpdateUserRequest, UserListParams } from '../types';
import { USER_ROLE_OPTIONS, USER_STATUS_OPTIONS } from '../types';

export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<UserListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null);
  const [createForm, setCreateForm] = useState<CreateUserRequest>({
    email: '',
    first_name: '',
    last_name: '',
    role: 'student'
  });
  const [editForm, setEditForm] = useState<UpdateUserRequest>({});
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadUsers = async (searchParams = filters) => {
    try {
      setLoading(true);
      const response = await get_users(searchParams);
      setUsers(response.items);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timer = setTimeout(() => {
      loadUsers(filters);
    }, 300);
    setSearchDebounce(timer);
    
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newUser = await create_user(createForm);
      setUsers(prev => [...prev, newUser]);
      setShowCreateModal(false);
      setCreateForm({
        email: '',
        first_name: '',
        last_name: '',
        role: 'student'
      });
      setToast('User created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    
    try {
      const updated = await update_user(editingUser.id, editForm);
      setUsers(prev => prev.map(u => u.id === updated.id ? updated : u));
      setShowEditModal(false);
      setEditingUser(null);
      setEditForm({});
      setToast('User updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusToggle = async (user: UserResponse) => {
    try {
      const newStatus = user.status === 'active' ? 'inactive' : 'active';
      const updated = await update_user(user.id, { status: newStatus });
      setUsers(prev => prev.map(u => u.id === updated.id ? updated : u));
      setToast(`User ${newStatus === 'active' ? 'activated' : 'deactivated'} successfully`);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (user: UserResponse) => {
    setEditingUser(user);
    setEditForm({
      first_name: user.first_name,
      last_name: user.last_name,
      phone: user.phone,
      status: user.status
    });
    setShowEditModal(true);
  };

  const getStatusBadge = (status: string) => (
    <span className={`status-badge status-${status}`}>
      {status}
    </span>
  );

  const columns: Column<UserResponse>[] = [
    { 
      key: 'full_name', 
      header: 'Name',
      render: (value, row) => value || `${row.first_name} ${row.last_name}`
    },
    { key: 'email', header: 'Email' },
    { 
      key: 'role', 
      header: 'Role',
      render: (value) => (
        <span className={`status-badge ${value === 'teacher' ? 'status-active' : 'status-pending'}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'student_id', header: 'Student ID' },
    { key: 'phone', header: 'Phone' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => getStatusBadge(String(value))
    },
    { 
      key: 'last_login', 
      header: 'Last Login',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : 'Never'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button 
            className="action-btn edit" 
            onClick={() => openEditModal(row)}
            title="Edit"
          >
            ✏️
          </button>
          <button 
            className={`action-btn ${row.status === 'active' ? 'delete' : ''}`}
            onClick={() => handleStatusToggle(row)}
            title={row.status === 'active' ? 'Deactivate' : 'Activate'}
          >
            {row.status === 'active' ? '🔒' : '🔓'}
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}

      <div className="page-header">
        <h1>Users Management</h1>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Add User
          </button>
        </div>
      </div>

      <div className="card filters-card">
        <div className="card-content">
          <div className="filters-grid">
            <div className="form-group">
              <label className="form-label">Role</label>
              <select 
                className="form-select"
                value={filters.role || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, role: e.target.value as any || undefined }))}
              >
                <option value="">All Roles</option>
                {USER_ROLE_OPTIONS.map(role => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Search</label>
              <input
                type="text"
                className="form-input"
                placeholder="Search by name or email..."
                value={filters.search || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value || undefined }))}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <DataTable
          data={users}
          columns={columns}
          loading={loading}
          emptyMessage="No users found"
        />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create User</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-content">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input
                      className="form-input"
                      value={createForm.first_name}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, first_name: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input
                      className="form-input"
                      value={createForm.last_name}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, last_name: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="form-group form-grid-full">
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
                    <label className="form-label">Password</label>
                    <input
                      type="password"
                      className="form-input"
                      value={createForm.password || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, password: e.target.value }))}
                      minLength={6}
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
                      {USER_ROLE_OPTIONS.map(role => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Student ID</label>
                    <input
                      className="form-input"
                      value={createForm.student_id || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, student_id: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={createForm.phone || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, phone: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn" onClick={() => setShowCreateModal(false)}>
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
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit User</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-content">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input
                      className="form-input"
                      value={editForm.first_name || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, first_name: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input
                      className="form-input"
                      value={editForm.last_name || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, last_name: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={editForm.phone || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, phone: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={editForm.status || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as any }))}
                    >
                      {USER_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn" onClick={() => setShowEditModal(false)}>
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