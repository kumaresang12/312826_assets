import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { UserWithProjects, UserStats } from '../types';
import { getUsers, getUserStats, deleteUser, resendInvite, revokeInvite } from '../api-client';

function getInitials(name: string): string {
  const parts = name.split(' ');
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getProjectColor(index: number): string {
  const colors = ['#6366F1', '#F472B6', '#34D399', '#FBBF24', '#60A5FA', '#A78BFA', '#F97316', '#10B981'];
  return colors[index % colors.length];
}

export default function UsersList() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserWithProjects[]>([]);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteModal, setDeleteModal] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadUsers();
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  async function loadData() {
    try {
      const [usersData, statsData] = await Promise.all([
        getUsers(),
        getUserStats()
      ]);
      setUsers(usersData);
      setStats(statsData);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  }

  async function loadUsers() {
    try {
      const usersData = await getUsers(search || undefined);
      setUsers(usersData);
    } catch (error) {
      console.error('Failed to load users:', error);
    }
  }

  async function handleDelete(userId: string) {
    try {
      await deleteUser(userId);
      setDeleteModal(null);
      loadData();
    } catch (error) {
      console.error('Failed to delete user:', error);
      alert(error instanceof Error ? error.message : 'Failed to delete user');
    }
  }

  async function handleResend(userId: string) {
    try {
      await resendInvite(userId);
      alert('Invitation resent');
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

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <div className="page-header-actions">
          <div className="search-input">
            <span className="icon">🔍</span>
            <input
              type="text"
              placeholder="Search users…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Link to="/users/new" className="btn btn-primary">
            + Add user
          </Link>
        </div>
      </div>

      {/* Table */}
      <div style={{ padding: '0' }}>
        {/* Table Header */}
        <div className="table-header" style={{ 
          display: 'grid', 
          gridTemplateColumns: '220px 80px 280px 60px 80px 100px 140px',
          background: '#F9FAFB'
        }}>
          <div className="table-header-cell">USER</div>
          <div className="table-header-cell">ROLE</div>
          <div className="table-header-cell">ASSIGNED PROJECTS</div>
          <div className="table-header-cell">TASKS</div>
          <div className="table-header-cell">STATUS</div>
          <div className="table-header-cell">JOINED</div>
          <div className="table-header-cell">ACTIONS</div>
        </div>

        {/* Table Body */}
        <div style={{ background: 'white' }}>
          {users.length === 0 ? (
            <div className="empty-state">No users found</div>
          ) : (
            users.map((user) => (
              <div 
                key={user.id} 
                className="table-row"
                style={{ 
                  display: 'grid', 
                  gridTemplateColumns: '220px 80px 280px 60px 80px 100px 140px',
                  alignItems: 'center',
                  background: user.status === 'pending' ? '#FFFBEB' : 'white'
                }}
              >
                {/* User */}
                <div className="table-cell" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {user.status === 'pending' ? (
                    <div 
                      className="avatar"
                      style={{ 
                        background: '#F3F4F6', 
                        border: '2px dashed #D1D5DB',
                        color: '#9CA3AF',
                        fontWeight: 400,
                        fontSize: '14px'
                      }}
                    >
                      ?
                    </div>
                  ) : (
                    <div 
                      className="avatar"
                      style={{ background: user.avatar_color }}
                    >
                      {getInitials(user.full_name)}
                    </div>
                  )}
                  <div>
                    <div style={{ 
                      fontSize: '13px', 
                      color: user.status === 'pending' ? '#9CA3AF' : '#111827' 
                    }}>
                      {user.status === 'pending' ? 'Pending invite' : user.full_name}
                    </div>
                    <div style={{ fontSize: '11px', color: '#9CA3AF' }}>{user.email}</div>
                  </div>
                </div>

                {/* Role */}
                <div className="table-cell">
                  {user.status === 'pending' ? (
                    <span className="role-badge" style={{ background: '#FEF9C3', color: '#854D0E' }}>
                      Pending
                    </span>
                  ) : (
                    <span className={`role-badge ${user.role}`}>
                      {user.role === 'admin' ? 'Admin' : 'Member'}
                    </span>
                  )}
                </div>

                {/* Assigned Projects */}
                <div className="table-cell">
                  {user.status === 'pending' ? (
                    <span style={{ color: '#D1D5DB', fontSize: '12px' }}>Not assigned</span>
                  ) : user.assigned_projects.length === 0 ? (
                    <span style={{ color: '#D1D5DB', fontSize: '12px' }}>Not assigned</span>
                  ) : (
                    <div className="assigned-projects">
                      {user.assigned_projects.slice(0, 3).map((project, idx) => (
                        <span key={project.id} className="assigned-project-tag">
                          <span 
                            className="project-color-dot" 
                            style={{ background: getProjectColor(idx) }}
                          />
                          <span style={{ maxWidth: '100px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {project.name.length > 15 ? project.name.slice(0, 15) + '…' : project.name}
                          </span>
                        </span>
                      ))}
                      {user.assigned_projects.length > 3 && (
                        <span className="assigned-overflow">
                          +{user.assigned_projects.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Tasks */}
                <div className="table-cell" style={{ 
                  color: user.status === 'pending' ? '#D1D5DB' : '#6B7280', 
                  fontSize: '12px' 
                }}>
                  {user.status === 'pending' ? '—' : user.task_count}
                </div>

                {/* Status */}
                <div className="table-cell">
                  <span className={`status-badge ${user.status}`}>
                    {user.status === 'active' ? 'Active' : 'Pending'}
                  </span>
                </div>

                {/* Joined */}
                <div className="table-cell" style={{ color: '#9CA3AF', fontSize: '12px' }}>
                  {formatDate(user.joined_at)}
                </div>

                {/* Actions */}
                <div className="table-cell" style={{ display: 'flex', gap: '16px' }}>
                  {user.status === 'pending' ? (
                    <>
                      <span 
                        className="action-link resend"
                        onClick={() => handleResend(user.id)}
                      >
                        Resend
                      </span>
                      <span 
                        className="action-link revoke"
                        onClick={() => handleRevoke(user.id)}
                      >
                        Revoke
                      </span>
                    </>
                  ) : (
                    <>
                      <span 
                        className="action-link edit"
                        onClick={() => navigate(`/users/${user.id}/edit`)}
                      >
                        Edit
                      </span>
                      <span 
                        className="action-link remove"
                        onClick={() => setDeleteModal(user.id)}
                      >
                        Remove
                      </span>
                    </>
                  )}
                </div>
              </div>
            ))
          )}

          {/* Add Row */}
          <div 
            className="add-row"
            onClick={() => navigate('/users/new')}
          >
            + Invite a new user
          </div>
        </div>

        {/* Footer Stats */}
        {stats && (
          <div className="footer-stats">
            <div className="footer-stat">
              <span className="footer-stat-label">Total users</span>
              <span className="footer-stat-value">{stats.total_users}</span>
            </div>
            <div className="footer-stat-divider" />
            <div className="footer-stat">
              <span className="footer-stat-label">Admins</span>
              <span className="footer-stat-value admin">{stats.admins}</span>
            </div>
            <div className="footer-stat-divider" />
            <div className="footer-stat">
              <span className="footer-stat-label">Members</span>
              <span className="footer-stat-value muted">{stats.members}</span>
            </div>
            <div className="footer-stat-divider" />
            <div className="footer-stat">
              <span className="footer-stat-label">Active</span>
              <span className="footer-stat-value success">{stats.active}</span>
            </div>
            <div className="footer-stat-divider" />
            <div className="footer-stat">
              <span className="footer-stat-label">Pending</span>
              <span className="footer-stat-value warning">{stats.pending}</span>
            </div>
            <div className="footer-stat-divider" />
            <div className="footer-stat">
              <span className="footer-stat-label">Total tasks</span>
              <span className="footer-stat-value primary">{stats.total_tasks}</span>
            </div>
          </div>
        )}
      </div>

      {/* Delete Modal */}
      {deleteModal && (
        <div className="modal-overlay" onClick={() => setDeleteModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">Remove User</h3>
            <p className="modal-message">
              Are you sure you want to remove this user? This will revoke their access and unassign them from all projects.
            </p>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setDeleteModal(null)}>
                Cancel
              </button>
              <button className="btn btn-danger" onClick={() => handleDelete(deleteModal)}>
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
