import { useState, useEffect } from 'react'
import { get_admin_users, update_admin_user } from '../api-client'
import type { AdminUser, AdminUserListParams, UpdateAdminUserRequest } from '../types'
import { USER_ROLE_OPTIONS, USER_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

function UsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AdminUserListParams>({});
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [editForm, setEditForm] = useState<UpdateAdminUserRequest>({});
  const [submitting, setSubmitting] = useState(false);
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
      const response = await get_admin_users(filters);
      setUsers(response.users);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setSubmitting(true);
    try {
      const updatedUser = await update_admin_user(editingUser.id, editForm);
      setUsers(prev => prev.map(user => user.id === updatedUser.id ? updatedUser : user));
      setShowEditModal(false);
      setEditingUser(null);
      setEditForm({});
      setToast('User updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (user: AdminUser) => {
    setEditingUser(user);
    setEditForm({
      role: user.role,
      status: user.status
    });
    setShowEditModal(true);
  };

  const columns: Column<AdminUser>[] = [
    { key: 'email', header: 'Email' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'role', header: 'Role', render: (value) => <span className={`pill pill-${value}`}>{String(value)}</span> },
    { key: 'status', header: 'Status', render: (value) => <span className={`pill pill-${value}`}>{String(value)}</span> },
    { key: 'last_login', header: 'Last Login', render: (value) => value ? new Date(String(value)).toLocaleString() : '-' },
    { 
      key: 'id', 
      header: 'Actions', 
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={(e) => { e.stopPropagation(); openEditModal(row); }}>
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
        <p className="page-subtitle">Manage system users and permissions</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select 
            className="select" 
            value={filters.role || ''} 
            onChange={(e) => setFilters(prev => ({ ...prev, role: e.target.value as any || undefined }))}
          >
            <option value="">All Roles</option>
            {USER_ROLE_OPTIONS.map(role => (
              <option key={role} value={role}>{role}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select 
            className="select" 
            value={filters.status || ''} 
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any || undefined }))}
          >
            <option value="">All Status</option>
            {USER_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input 
            className="input" 
            value={filters.search || ''} 
            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value || undefined }))}
            placeholder="Search users..."
          />
        </div>
      </div>

      {error && (
        <div className="card">
          <div className="card-body">
            <p style={{ color: 'var(--error)' }}>Error: {error}</p>
          </div>
        </div>
      )}

      <DataTable
        data={users}
        columns={columns}
        loading={loading}
        emptyMessage="No users found."
      />

      {showEditModal && editingUser && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit User</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div style={{ marginBottom: '16px', padding: '12px', background: 'var(--background)', borderRadius: 'var(--radius)' }}>
                <strong>{editingUser.first_name} {editingUser.last_name}</strong><br />
                <small style={{ color: 'var(--text-muted)' }}>{editingUser.email}</small>
              </div>
              
              <form onSubmit={handleEditSubmit}>
                <div className="form-group">
                  <label className="form-label">Role <span className="required">*</span></label>
                  <select 
                    className="form-input" 
                    value={editForm.role || editingUser.role} 
                    onChange={(e) => setEditForm(prev => ({ ...prev, role: e.target.value as any }))}
                    required
                  >
                    {USER_ROLE_OPTIONS.map(role => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Status <span className="required">*</span></label>
                  <select 
                    className="form-input" 
                    value={editForm.status || editingUser.status} 
                    onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as any }))}
                    required
                  >
                    {USER_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn" disabled={submitting}>
                    {submitting ? 'Updating...' : 'Update User'}
                  </button>
                </div>
              </form>
            </div>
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