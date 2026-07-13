import { useState, useEffect } from 'react';
import { get_user, update_user } from '../api-client';
import type { UserResponse, UpdateUserRequest } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null);
  const [editForm, setEditForm] = useState<UpdateUserRequest>({});
  const [updating, setUpdating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadUsers = async () => {
    try {
      const userId = localStorage.getItem('user_id');
      if (userId) {
        const user = await get_user(userId);
        setUsers([user]);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (user: UserResponse) => {
    setEditingUser(user);
    setEditForm({
      email: user.email
    });
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    setUpdating(true);
    try {
      const updated = await update_user(editingUser.id, editForm);
      setUsers(prev => prev.map(u => u.id === updated.id ? updated : u));
      setEditingUser(null);
      setToast('User updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUpdating(false);
    }
  };

  const columns: Column<UserResponse>[] = [
    { key: 'email', header: 'Email' },
    { 
      key: 'email_verified', 
      header: 'Email Verified',
      render: (value) => (
        <span className={`badge ${value ? 'badge-completed' : 'badge-phase-1'}`}>
          {value ? 'Verified' : 'Pending'}
        </span>
      )
    },
    { 
      key: 'onboarding_completed', 
      header: 'Onboarding',
      render: (value) => (
        <span className={`badge ${value ? 'badge-completed' : 'badge-phase-2'}`}>
          {value ? 'Completed' : 'In Progress'}
        </span>
      )
    },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button onClick={() => handleEdit(row)} className="btn btn-sm btn-primary">
          Edit
        </button>
      )
    }
  ];

  if (loading) return <div className="loading">Loading users...</div>;
  if (error) return <div className="error">Error: {error}</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <p className="page-subtitle">Manage user accounts</p>
      </div>

      <div className="card">
        <DataTable data={users} columns={columns} />
      </div>

      {editingUser && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit User</h2>
              <button 
                className="modal-close"
                onClick={() => setEditingUser(null)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleUpdate}>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={editForm.email || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, email: e.target.value }))}
                  required
                />
              </div>

              <div className="modal-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setEditingUser(null)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={updating}
                >
                  {updating ? 'Updating...' : 'Update User'}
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