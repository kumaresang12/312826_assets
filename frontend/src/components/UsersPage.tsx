import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import type { UserWithDetails, DashboardStats } from '../types';
import { listUsers, deleteUser, resendInvite, revokeInvite, getDashboardStats } from '../api-client';

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getInitials(name: string): string {
  const parts = name.trim().split(' ');
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return parts[0]?.substring(0, 2).toUpperCase() || '??';
}

function getRoleBadgeClass(role: string): string {
  return role === 'admin' ? 'role-admin' : 'role-member';
}

function getRoleLabel(role: string): string {
  return role === 'admin' ? 'Admin' : 'Member';
}

function getStatusBadgeClass(status: string): string {
  switch (status) {
    case 'active': return 'status-active';
    case 'inactive': return 'status-inactive';
    case 'pending': return 'status-pending';
    default: return 'status-inactive';
  }
}

function getStatusLabel(status: string): string {
  switch (status) {
    case 'active': return 'Active';
    case 'inactive': return 'Inactive';
    case 'pending': return 'Pending';
    default: return status;
  }
}

function getProjectDotColor(status: string): string {
  switch (status) {
    case 'on_track': return '#34D399';
    case 'at_risk': return '#F472B6';
    case 'overdue': return '#EF4444';
    case 'planning': return '#FBBF24';
    default: return '#6366F1';
  }
}

export default function UsersPage() {
  const [users, setUsers] = useState<UserWithDetails[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [usersRes, statsRes] = await Promise.all([
        listUsers({ page_size: 50 }),
        getDashboardStats()
      ]);
      setUsers(usersRes.items);
      setStats(statsRes);
    } catch (err) {
      console.error('Failed to fetch users:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleRemove = async (userId: string) => {
    if (!confirm('Are you sure you want to remove this user? This action cannot be undone.')) {
      return;
    }
    try {
      await deleteUser(userId);
      fetchData();
    } catch (err) {
      console.error('Failed to remove user:', err);
      alert('Failed to remove user');
    }
  };

  const handleResend = async (userId: string) => {
    try {
      await resendInvite(userId);
      alert('Invitation resent successfully');
    } catch (err) {
      console.error('Failed to resend invite:', err);
      alert('Failed to resend invitation');
    }
  };

  const handleRevoke = async (userId: string) => {
    if (!confirm('Are you sure you want to revoke this invitation?')) {
      return;
    }
    try {
      await revokeInvite(userId);
      fetchData();
    } catch (err) {
      console.error('Failed to revoke invite:', err);
      alert('Failed to revoke invitation');
    }
  };

  if (loading) {
    return <div className="table-container" style={{ padding: 40, textAlign: 'center' }}>Loading...</div>;
  }

  return (
    <div className="table-content user-table">
      <div className="table-header">
        <div className="table-header-cell col-user">USER</div>
        <div className="table-header-cell col-role">ROLE</div>
        <div className="table-header-cell col-assigned">ASSIGNED PROJECTS</div>
        <div className="table-header-cell col-tasks">TASKS</div>
        <div className="table-header-cell col-status">STATUS</div>
        <div className="table-header-cell col-joined">JOINED</div>
        <div className="table-header-cell col-actions">ACTIONS</div>
      </div>
      
      <div className="table-body">
        {users.map((user) => (
          <div 
            key={user.id} 
            className={`table-row table-row-user ${user.status === 'pending' ? 'pending' : ''}`}
          >
            <div className="table-cell col-user">
              <div className="user-info">
                {user.status === 'pending' ? (
                  <div className="avatar-pending">?</div>
                ) : (
                  <div
                    className="avatar avatar-lg"
                    style={{ backgroundColor: user.avatar_color }}
                  >
                    {getInitials(user.full_name)}
                  </div>
                )}
                <div className="user-details">
                  <span className={`user-name ${user.status === 'pending' ? 'pending' : ''}`}>
                    {user.status === 'pending' ? 'Pending invite' : user.full_name}
                  </span>
                  <span className="user-email">{user.email}</span>
                </div>
              </div>
            </div>
            
            <div className="table-cell col-role">
              <span className={`role-badge ${getRoleBadgeClass(user.role)}`}>
                {user.status === 'pending' ? 'Pending' : getRoleLabel(user.role)}
              </span>
            </div>
            
            <div className="table-cell col-assigned">
              {user.assigned_projects.length === 0 ? (
                <span className="not-assigned">Not assigned</span>
              ) : (
                <div className="project-chips">
                  {user.assigned_projects.slice(0, 3).map((project) => (
                    <div key={project.id} className="project-chip">
                      <span 
                        className="project-chip-dot" 
                        style={{ backgroundColor: getProjectDotColor(project.status) }}
                      />
                      <span>{project.name.length > 18 ? project.name.substring(0, 18) + '…' : project.name}</span>
                    </div>
                  ))}
                  {user.assigned_projects.length > 3 && (
                    <span className="overflow-count">+{user.assigned_projects.length - 3}</span>
                  )}
                </div>
              )}
            </div>
            
            <div className="table-cell col-tasks">
              {user.status === 'pending' ? (
                <span className="tasks-dash">—</span>
              ) : (
                <span className="tasks-count">{user.task_count}</span>
              )}
            </div>
            
            <div className="table-cell col-status">
              <span className={`status-badge ${getStatusBadgeClass(user.status)}`}>
                {getStatusLabel(user.status)}
              </span>
            </div>
            
            <div className="table-cell col-joined">
              <span className="due-date">
                {formatDate(user.joined_at || user.created_at)}
              </span>
            </div>
            
            <div className="table-cell col-actions">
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
                  <Link to={`/users/${user.id}/edit`} className="action-link action-edit">
                    Edit
                  </Link>
                  <button
                    className="action-link action-delete"
                    onClick={() => handleRemove(user.id)}
                  >
                    Remove
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
      
      <div className="table-add-row">
        <Link to="/users/new" className="table-add-link">
          + Invite a new user
        </Link>
      </div>
      
      {stats && (
        <div className="stats-footer">
          <div className="stat-item">
            <span className="stat-label">Total users</span>
            <span className="stat-value">{stats.total_users}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Admins</span>
            <span className="stat-value admin">{stats.admin_users}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Members</span>
            <span className="stat-value">{stats.member_users}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Active</span>
            <span className="stat-value active">{stats.active_users}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Pending</span>
            <span className="stat-value pending">{stats.pending_users}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Total tasks</span>
            <span className="stat-value primary">{stats.total_tasks}</span>
          </div>
        </div>
      )}
    </div>
  );
}

// Export the search component for the header
export function UsersSearch({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <input
      type="text"
      className="search-input"
      placeholder="🔍 Search users…"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
