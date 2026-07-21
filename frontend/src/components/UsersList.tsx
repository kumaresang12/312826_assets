import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { UserWithProjects, UserStats } from '../types';
import { getUsers, getUserStats, deleteUser, resendInvite, revokeInvite } from '../api-client';

const PROJECT_COLORS: Record<string, string> = {
  on_track: '#6366F1',
  at_risk: '#F472B6',
  planning: '#FBBF24',
  overdue: '#EF4444',
};

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

function ConfirmModal({ isOpen, title, message, confirmText = 'Delete', onConfirm, onCancel }: ConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3 className="modal-title">{title}</h3>
        <p className="modal-text">{message}</p>
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={onCancel}>Cancel</button>
          <button className="btn btn-danger" onClick={onConfirm}>{confirmText}</button>
        </div>
      </div>
    </div>
  );
}

export default function UsersList() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserWithProjects[]>([]);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; user: UserWithProjects | null }>({
    isOpen: false,
    user: null,
  });

  useEffect(() => {
    loadData();
  }, [search]);

  async function loadData() {
    try {
      const [usersData, statsData] = await Promise.all([
        getUsers(search || undefined),
        getUserStats(),
      ]);
      setUsers(usersData);
      setStats(statsData);
    } catch (error) {
      console.error('Failed to load users:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (!deleteModal.user) return;
    try {
      await deleteUser(deleteModal.user.id);
      setDeleteModal({ isOpen: false, user: null });
      loadData();
    } catch (error) {
      console.error('Failed to delete user:', error);
    }
  }

  async function handleResend(userId: string) {
    try {
      await resendInvite(userId);
      // Show success message or toast
    } catch (error) {
      console.error('Failed to resend invite:', error);
    }
  }

  async function handleRevoke(userId: string) {
    try {
      await revokeInvite(userId);
      loadData();
    } catch (error) {
      console.error('Failed to revoke invite:', error);
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <div className="page-header-actions">
          <input
            type="text"
            className="search-input"
            placeholder="🔍 Search users…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Link to="/users/new" className="btn btn-primary">+ Add user</Link>
        </div>
      </div>

      {loading ? (
        <div className="loading">Loading users...</div>
      ) : (
        <div className="table-container users-table">
          <div className="table-header">
            <span className="table-header-cell">USER</span>
            <span className="table-header-cell">ROLE</span>
            <span className="table-header-cell">ASSIGNED PROJECTS</span>
            <span className="table-header-cell">TASKS</span>
            <span className="table-header-cell">STATUS</span>
            <span className="table-header-cell">JOINED</span>
            <span className="table-header-cell">ACTIONS</span>
          </div>

          {users.map((user) => (
            <div key={user.id} className={`table-row ${user.status === 'pending' ? 'pending' : ''}`}>
              <div className="table-cell">
                <div className="user-cell">
                  {user.status === 'pending' ? (
                    <div className="avatar avatar-lg avatar-pending">?</div>
                  ) : (
                    <div
                      className="avatar avatar-lg"
                      style={{ backgroundColor: user.avatar_color || '#6366F1' }}
                    >
                      {user.initials}
                    </div>
                  )}
                  <div className="user-info">
                    <span className="user-name">{user.status === 'pending' ? 'Pending invite' : user.full_name}</span>
                    <span className="user-email">{user.email}</span>
                  </div>
                </div>
              </div>
              <div className="table-cell">
                {user.status === 'pending' ? (
                  <span className="status-badge status-pending">Pending</span>
                ) : (
                  <span className={`role-badge role-${user.role}`}>
                    {user.role === 'admin' ? 'Admin' : 'Member'}
                  </span>
                )}
              </div>
              <div className="table-cell">
                {user.status === 'pending' ? (
                  <span className="not-assigned">Not assigned</span>
                ) : (
                  <div className="assigned-projects">
                    {user.assigned_projects.slice(0, 2).map((project) => (
                      <div key={project.id} className="project-tag">
                        <div
                          className="project-tag-dot"
                          style={{ backgroundColor: PROJECT_COLORS[project.status] || '#6366F1' }}
                        />
                        <span className="project-tag-name">{project.name.split(' ').slice(0, 2).join(' ')}</span>
                      </div>
                    ))}
                    {user.assigned_projects.length > 2 && (
                      <span className="projects-overflow">+{user.assigned_projects.length - 2}</span>
                    )}
                  </div>
                )}
              </div>
              <div className="table-cell">
                {user.status === 'pending' ? (
                  <span className="tasks-dash">—</span>
                ) : (
                  <span className="tasks-count">{user.task_count}</span>
                )}
              </div>
              <div className="table-cell">
                <span className={`status-badge status-${user.status}`}>
                  {user.status === 'active' ? 'Active' : 'Pending'}
                </span>
              </div>
              <div className="table-cell">
                <span className="date-text" style={{ color: '#9CA3AF' }}>{formatDate(user.joined_at)}</span>
              </div>
              <div className="table-cell">
                <div className="actions-cell">
                  {user.status === 'pending' ? (
                    <>
                      <button
                        className="action-link action-resend"
                        onClick={() => handleResend(user.id)}
                      >
                        Resend
                      </button>
                      <button
                        className="action-link action-delete"
                        onClick={() => handleRevoke(user.id)}
                      >
                        Revoke
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        className="action-link action-edit"
                        onClick={() => navigate(`/users/${user.id}/edit`)}
                      >
                        Edit
                      </button>
                      <button
                        className="action-link action-delete"
                        onClick={() => setDeleteModal({ isOpen: true, user })}
                      >
                        Remove
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}

          <div className="add-row" onClick={() => navigate('/users/new')}>
            <span className="add-row-text">+ Invite a new user</span>
          </div>
        </div>
      )}

      {stats && (
        <div className="stats-footer">
          <div className="stat-item">
            <span className="stat-label">Total users</span>
            <span className="stat-value total">{stats.total}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Admins</span>
            <span className="stat-value admins">{stats.admins}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Members</span>
            <span className="stat-value members">{stats.members}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Active</span>
            <span className="stat-value active">{stats.active}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Pending</span>
            <span className="stat-value pending">{stats.pending}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Total tasks</span>
            <span className="stat-value primary">{stats.total_tasks}</span>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={deleteModal.isOpen}
        title="Remove user?"
        message={`Are you sure you want to remove "${deleteModal.user?.full_name}"? This will revoke their access and unassign all projects.`}
        confirmText="Remove"
        onConfirm={handleDelete}
        onCancel={() => setDeleteModal({ isOpen: false, user: null })}
      />
    </div>
  );
}
