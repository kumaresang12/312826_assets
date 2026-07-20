import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import type { UserListItem, UserStatsResponse } from '../types';
import { listUsers, getUserStats, deleteUser, resendUserInvite, revokeUserInvite } from '../api-client';

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function UsersPage() {
  const [users, setUsers] = useState<UserListItem[]>([]);
  const [stats, setStats] = useState<UserStatsResponse | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async (searchTerm?: string) => {
    try {
      const [usersRes, statsRes] = await Promise.all([
        listUsers({ search: searchTerm }),
        getUserStats()
      ]);
      setUsers(usersRes.items);
      setStats(statsRes);
    } catch (error) {
      console.error('Failed to load users:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const timer: ReturnType<typeof setTimeout> = setTimeout(() => {
      loadData(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, loadData]);

  const handleRemove = async (userId: string, userName: string) => {
    if (!window.confirm(`Are you sure you want to remove ${userName}? This will revoke access and unassign all projects.`)) {
      return;
    }
    try {
      await deleteUser(userId);
      loadData(search);
    } catch (error) {
      console.error('Failed to remove user:', error);
    }
  };

  const handleResend = async (userId: string) => {
    try {
      await resendUserInvite(userId);
      loadData(search);
    } catch (error) {
      console.error('Failed to resend invite:', error);
    }
  };

  const handleRevoke = async (userId: string, email: string) => {
    if (!window.confirm(`Are you sure you want to revoke the invitation for ${email}?`)) {
      return;
    }
    try {
      await revokeUserInvite(userId);
      loadData(search);
    } catch (error) {
      console.error('Failed to revoke invite:', error);
    }
  };

  // Generate a color for a project based on its name (deterministic)
  const getProjectColor = (name: string): string => {
    const colors = ['#6366F1', '#F472B6', '#34D399', '#A78BFA', '#60A5FA', '#FBBF24', '#F97316', '#EF4444', '#10B981', '#8B5CF6'];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  };

  if (loading) {
    return (
      <div className="page-content">
        <div className="page-header">
          <h1 className="page-title">Users</h1>
        </div>
        <div style={{ padding: 24, color: '#6B7280' }}>Loading...</div>
      </div>
    );
  }

  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <div className="header-actions">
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

      <div className="users-table-header">
        <span>USER</span>
        <span>ROLE</span>
        <span>ASSIGNED PROJECTS</span>
        <span>TASKS</span>
        <span>STATUS</span>
        <span>JOINED</span>
        <span>ACTIONS</span>
      </div>

      <div className="users-table-body">
        {users.map((user) => (
          <div key={user.id} className={`users-table-row ${user.status === 'pending' ? 'pending-row' : ''}`}>
            <div className="user-cell">
              {user.status === 'pending' ? (
                <div className="user-avatar-pending">?</div>
              ) : (
                <div className="user-avatar" style={{ backgroundColor: user.avatar_color }}>
                  {user.initials}
                </div>
              )}
              <div className="user-info">
                <div className={`user-name ${user.status === 'pending' ? 'pending-text' : ''}`}>
                  {user.status === 'pending' ? 'Pending invite' : user.full_name}
                </div>
                <div className="user-email">{user.email}</div>
              </div>
            </div>

            <div className="role-cell">
              <span className={`role-badge ${user.role}`}>
                {user.role === 'admin' ? 'Admin' : 'Member'}
              </span>
            </div>

            <div className="projects-cell">
              {user.status === 'pending' || user.assigned_projects.length === 0 ? (
                <span className="no-projects">Not assigned</span>
              ) : (
                <>
                  {user.assigned_projects.slice(0, 3).map((project) => (
                    <span key={project.id} className="project-tag">
                      <span className="project-dot" style={{ backgroundColor: getProjectColor(project.name) }}></span>
                      {project.name}
                    </span>
                  ))}
                  {user.assigned_projects.length > 3 && (
                    <span className="projects-overflow">+{user.assigned_projects.length - 3}</span>
                  )}
                </>
              )}
            </div>

            <div className="tasks-cell-users">
              {user.status === 'pending' ? (
                <span className="no-tasks">—</span>
              ) : (
                <span>{user.tasks_count}</span>
              )}
            </div>

            <div className="status-cell-users">
              <span className={`user-status-badge ${user.status}`}>
                {user.status === 'active' ? 'Active' : user.status === 'pending' ? 'Pending' : 'Inactive'}
              </span>
            </div>

            <div className="joined-cell">
              {formatDate(user.joined_at)}
            </div>

            <div className="actions-cell">
              {user.status === 'pending' ? (
                <>
                  <button className="action-link resend" onClick={() => handleResend(user.id)}>Resend</button>
                  <button className="action-link delete" onClick={() => handleRevoke(user.id, user.email)}>Revoke</button>
                </>
              ) : (
                <>
                  <Link to={`/users/${user.id}/edit`} className="action-link edit">Edit</Link>
                  <button className="action-link delete" onClick={() => handleRemove(user.id, user.full_name)}>Remove</button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="add-user-row">
        <Link to="/users/new" className="add-user-text">+ Invite a new user</Link>
      </div>

      {stats && (
        <div className="stats-footer">
          <div className="stat-item">
            <div className="stat-label">Total users</div>
            <div className="stat-value">{stats.total_users}</div>
          </div>
          <div className="stat-item">
            <div className="stat-label">Admins</div>
            <div className="stat-value admins">{stats.admins}</div>
          </div>
          <div className="stat-item">
            <div className="stat-label">Members</div>
            <div className="stat-value members">{stats.members}</div>
          </div>
          <div className="stat-item">
            <div className="stat-label">Active</div>
            <div className="stat-value active">{stats.active}</div>
          </div>
          <div className="stat-item">
            <div className="stat-label">Pending</div>
            <div className="stat-value pending">{stats.pending}</div>
          </div>
          <div className="stat-item">
            <div className="stat-label">Total tasks</div>
            <div className="stat-value total-tasks">{stats.total_tasks}</div>
          </div>
        </div>
      )}
    </div>
  );
}