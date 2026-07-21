import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getUsers, deleteUser, resendInvite, revokeInvite } from '../api-client';
import type { UserWithDetails, UserStats, UserRole, UserStatus } from '../types';

// Format date for display
const formatDate = (dateStr: string): string => {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

// Get role badge class
const getRoleBadgeClass = (role: UserRole): string => {
  return role === 'Admin' ? 'badge-admin' : 'badge-member';
};

// Get status badge class
const getStatusBadgeClass = (status: UserStatus): string => {
  return status === 'Active' ? 'badge-active' : 'badge-pending';
};

// Project colors for dots
const projectColors = [
  '#6366F1',
  '#FBBF24',
  '#F472B6',
  '#34D399',
  '#60A5FA',
  '#A78BFA',
  '#F97316',
  '#EF4444',
  '#10B981',
  '#8B5CF6',
];

export default function UsersList() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserWithDetails[]>([]);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchUsers = async () => {
    try {
      const response = await getUsers(search || undefined);
      setUsers(response.users);
      setStats(response.stats);
    } catch (error) {
      console.error('Failed to fetch users:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [search]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleDelete = async (userId: string) => {
    try {
      await deleteUser(userId);
      setDeleteConfirm(null);
      setToast({ message: 'User removed successfully', type: 'success' });
      fetchUsers();
    } catch (error) {
      console.error('Failed to delete user:', error);
      setToast({ message: 'Failed to remove user', type: 'error' });
    }
  };

  const handleResendInvite = async (userId: string) => {
    try {
      await resendInvite(userId);
      setToast({ message: 'Invitation resent successfully', type: 'success' });
    } catch (error) {
      console.error('Failed to resend invite:', error);
      setToast({ message: 'Failed to resend invitation', type: 'error' });
    }
  };

  const handleRevokeInvite = async (userId: string) => {
    try {
      await revokeInvite(userId);
      setToast({ message: 'Invitation revoked', type: 'success' });
      fetchUsers();
    } catch (error) {
      console.error('Failed to revoke invite:', error);
      setToast({ message: 'Failed to revoke invitation', type: 'error' });
    }
  };

  if (loading) {
    return (
      <div className="main-content">
        <div className="loading">Loading users...</div>
      </div>
    );
  }

  return (
    <div className="main-content">
      <header className="page-header">
        <h1 className="page-title">Users</h1>
        <div className="page-header-actions">
          <input
            type="text"
            className="search-input"
            placeholder="🔍 Search users…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Link to="/users/new" className="btn btn-primary">
            + Add user
          </Link>
        </div>
      </header>

      <div className="data-table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: '20%' }}>USER</th>
              <th style={{ width: '8%' }}>ROLE</th>
              <th style={{ width: '28%' }}>ASSIGNED PROJECTS</th>
              <th style={{ width: '7%' }}>TASKS</th>
              <th style={{ width: '10%' }}>STATUS</th>
              <th style={{ width: '12%' }}>JOINED</th>
              <th style={{ width: '15%' }}>ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => {
              const isPending = user.status === 'Pending';
              return (
                <tr
                  key={user.id}
                  className={isPending ? 'pending-user-row' : ''}
                >
                  <td>
                    <div className="user-cell">
                      <div
                        className={`avatar avatar-md ${
                          isPending ? 'pending-avatar' : ''
                        }`}
                        style={
                          isPending
                            ? {}
                            : { backgroundColor: user.avatar_color }
                        }
                      >
                        {isPending
                          ? '?'
                          : user.full_name
                              .split(' ')
                              .map((n) => n[0])
                              .join('')
                              .toUpperCase()
                              .slice(0, 2)}
                      </div>
                      <div className="user-cell-info">
                        <span
                          className={`user-cell-name ${
                            isPending ? 'pending-name' : ''
                          }`}
                        >
                          {isPending ? 'Pending invite' : user.full_name}
                        </span>
                        <span className="user-cell-email">{user.email}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span
                      className={`badge ${
                        isPending
                          ? 'badge-pending'
                          : getRoleBadgeClass(user.role)
                      }`}
                    >
                      {isPending ? 'Pending' : user.role}
                    </span>
                  </td>
                  <td>
                    {isPending ? (
                      <span className="pending-projects">Not assigned</span>
                    ) : (
                      <div className="assigned-projects">
                        {user.assigned_projects.slice(0, 3).map((proj, idx) => (
                          <div key={idx} className="assigned-project">
                            <div
                              className="assigned-project-dot"
                              style={{
                                backgroundColor:
                                  projectColors[idx % projectColors.length],
                              }}
                            />
                            <span className="assigned-project-name">
                              {proj.length > 16
                                ? proj.substring(0, 16) + '…'
                                : proj}
                            </span>
                          </div>
                        ))}
                        {user.assigned_projects.length > 3 && (
                          <span className="assigned-projects-overflow">
                            +{user.assigned_projects.length - 3}
                          </span>
                        )}
                      </div>
                    )}
                  </td>
                  <td>
                    <span className={`tasks-text ${isPending ? 'pending-projects' : ''}`}>
                      {isPending ? '—' : user.task_count}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${getStatusBadgeClass(user.status)}`}>
                      {user.status}
                    </span>
                  </td>
                  <td>
                    <span className="date-text muted">
                      {formatDate(user.joined_at)}
                    </span>
                  </td>
                  <td>
                    <div className="actions-cell">
                      {isPending ? (
                        <>
                          <button
                            className="btn-text muted"
                            onClick={() => handleResendInvite(user.id)}
                          >
                            Resend
                          </button>
                          <button
                            className="btn-text danger"
                            onClick={() => handleRevokeInvite(user.id)}
                          >
                            Revoke
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            className="btn-text primary"
                            onClick={() => navigate(`/users/${user.id}/edit`)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn-text danger"
                            onClick={() => setDeleteConfirm(user.id)}
                          >
                            Remove
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="add-row">
          <Link to="/users/new" className="add-row-text">
            + Invite a new user
          </Link>
        </div>
      </div>

      {stats && (
        <footer className="stats-footer">
          <div className="stat-item">
            <span className="stat-label">Total users</span>
            <span className="stat-value primary">{stats.total}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Admins</span>
            <span className="stat-value admin">{stats.admins}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Members</span>
            <span className="stat-value muted">{stats.members}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Active</span>
            <span className="stat-value success">{stats.active}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Pending</span>
            <span className="stat-value warning">{stats.pending}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Total tasks</span>
            <span className="stat-value accent">{stats.total_tasks}</span>
          </div>
        </footer>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="modal-title">Remove User</h3>
            <p className="modal-message">
              Are you sure you want to remove this user? This action will revoke
              their access and unassign them from all projects.
            </p>
            <div className="modal-actions">
              <button
                className="btn btn-secondary"
                onClick={() => setDeleteConfirm(null)}
              >
                Cancel
              </button>
              <button
                className="btn btn-danger"
                onClick={() => handleDelete(deleteConfirm)}
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className={`toast ${toast.type}`}>{toast.message}</div>
      )}
    </div>
  );
}
