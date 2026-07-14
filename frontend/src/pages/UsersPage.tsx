import { useState, useEffect } from 'react';
import { get_users, create_user, update_user } from '../api-client';
import type { UserResponse, UserRequest, UsersListParams } from '../types';
import { USER_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null);
  const [filters, setFilters] = useState<UsersListParams>({});

  const [createForm, setCreateForm] = useState<UserRequest>({
    name: '',
    email: '',
    learning_goals: '',
    preferences: {},
    status: 'active'
  });

  const [editForm, setEditForm] = useState<UserRequest | null>(null);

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
    setLoading(true);
    try {
      const response = await get_users(filters);
      setUsers(response.users);
    } catch (error) {
      setToast((error as Error).message);
    }
    setLoading(false);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newUser = await create_user(createForm);
      setUsers([newUser, ...users]);
      setShowCreateModal(false);
      setCreateForm({ name: '', email: '', learning_goals: '', preferences: {}, status: 'active' });
      setToast('User created successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser || !editForm) return;
    
    try {
      const updatedUser = await update_user(editingUser.id, editForm);
      setUsers(users.map(u => u.id === updatedUser.id ? updatedUser : u));
      setShowEditModal(false);
      setEditingUser(null);
      setEditForm(null);
      setToast('User updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const openEditModal = (user: UserResponse) => {
    setEditingUser(user);
    setEditForm({
      name: user.name,
      email: user.email,
      learning_goals: user.learning_goals || '',
      preferences: user.preferences || {},
      status: user.status
    });
    setShowEditModal(true);
  };

  const columns: Column<UserResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => <span className={`pill pill-${value}`}>{String(value)}</span>
    },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add User
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            className="input"
            type="text"
            placeholder="Search users..."
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
          >
            <option value="">All statuses</option>
            {USER_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
        </div>
      ) : (
        <DataTable data={users} columns={columns} onRowClick={openEditModal} />
      )}

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Create User</h2>
              <button className="close-btn" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  className="form-input"
                  type="text"
                  required
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  className="form-input"
                  type="email"
                  required
                  value={createForm.email}
                  onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Learning Goals</label>
                <textarea
                  className="form-textarea"
                  value={createForm.learning_goals}
                  onChange={(e) => setCreateForm({ ...createForm, learning_goals: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Preferences (JSON)</label>
                <textarea
                  className="form-textarea"
                  value={JSON.stringify(createForm.preferences, null, 2)}
                  onChange={(e) => {
                    try {
                      setCreateForm({ ...createForm, preferences: JSON.parse(e.target.value) });
                    } catch {}
                  }}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={createForm.status}
                  onChange={(e) => setCreateForm({ ...createForm, status: e.target.value as any })}
                >
                  {USER_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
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

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit User</h2>
              <button className="close-btn" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  className="form-input"
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  className="form-input"
                  type="email"
                  required
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Learning Goals</label>
                <textarea
                  className="form-textarea"
                  value={editForm.learning_goals}
                  onChange={(e) => setEditForm({ ...editForm, learning_goals: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Preferences (JSON)</label>
                <textarea
                  className="form-textarea"
                  value={JSON.stringify(editForm.preferences, null, 2)}
                  onChange={(e) => {
                    try {
                      setEditForm({ ...editForm, preferences: JSON.parse(e.target.value) });
                    } catch {}
                  }}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                >
                  {USER_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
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

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}