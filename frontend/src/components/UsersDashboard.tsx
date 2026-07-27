/**
 * Users Dashboard - Main listing screen
 */
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { getUsers, getUserStats, deleteUser, resendInvite, revokeInvite } from '../api-client';
import type { UserWithProjects, UserStats, UserStatus, UserRole } from '../types';

// Map status to CSS class
function getStatusClass(status: UserStatus): string {
  switch (status) {
    case 'Active': return 'active';
    case 'Pending': return 'pending';
    case 'Inactive': return 'planning';
    default: return '';
  }
}

// Map role to CSS class
function getRoleClass(role: UserRole): string {
  return role === 'Admin' ? 'admin' : 'member';
}

// Format date for display
function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// Get initials from name
function getInitials(name: string): string {
  const parts = name.split(' ');
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

// Project colors for dots
const PROJECT_COLORS: Record<string, string> = {
  'Website Redesign Q3': '#6366F1',
  'Website Redesign': '#6366F1',
  'Mobile App v2': '#F472B6',
  'Q3 Marketing Campaign': '#34D399',
  'Q3 Marketing': '#34D399',
  'Brand Refresh': '#FBBF24',
  'API Integration v3': '#60A5FA',
  'Customer Portal Redesign': '#A78BFA',
  'Customer Portal': '#A78BFA',
  'Portal Redesign': '#A78BFA',
  'Portal': '#A78BFA',
  'Data Analytics Dashboard': '#F97316',
  'Data Analytics': '#F97316',
  'Onboarding Revamp': '#10B981',
  'Security Audit 2026': '#EF4444',
  'Security Audit': '#EF4444',
  'Internal Tools Platform': '#8B5CF6',
  'Internal Tools': '#8B5CF6',
};

function getProjectColor(name: string): string {
  // Try exact match first
  if (PROJECT_COLORS[name]) return PROJECT_COLORS[name];
  // Try partial match
  for (const [key, color] of Object.entries(PROJECT_COLORS)) {
    if (name.includes(key) || key.includes(name)) return color;
  }
  return '#6366F1';
}

export function UsersDashboard() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserWithProjects[]>([]);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [usersData, statsData] = await Promise.all([
        getUsers(searchQuery || undefined),
        getUserStats(),
      ]);
      setUsers(usersData);
      setStats(statsData);
    } catch (error) {
      console.error('Failed to fetch users:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [searchQuery]);

  const handleDelete = async (id: string, name: string) => {
    if (window.confirm(`Are you sure you want to remove "${name}"? This will revoke access and unassign all projects.`)) {
      try {
        await deleteUser(id);
        fetchData();
      } catch (error) {
        console.error('Failed to delete user:', error);
      }
    }
  };

  const handleResend = async (id: string) => {
    try {
      await resendInvite(id);
      alert('Invitation resent successfully');
    } catch (error) {
      console.error('Failed to resend invite:', error);
    }
  };

  const handleRevoke = async (id: string, email: string) => {
    if (window.confirm(`Are you sure you want to revoke the invitation for "${email}"?`)) {
      try {
        await revokeInvite(id);
        fetchData();
      } catch (error) {
        console.error('Failed to revoke invite:', error);
      }
    }
  };

  const handleAddUser = () => {
    navigate('/users/new');
  };

  return (
    <div className="main-content">
      <header className="page-header">
        <h1 className="page-title">Users</h1>
        <div className="page-header-actions">
          <div className="search-input-wrapper">
            <Search size={12} className="search-icon" style={{ color: '#9CA3AF' }} />
            <input
              type="text"
              className="search-input"
              placeholder="🔍 Search users…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Link to="/users/new" className="btn btn-primary">
            + Add user
          </Link>
        </div>
      </header>

      {loading ? (
        <div className="loading">Loading...</div>
      ) : (
        <>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '220px', paddingLeft: '24px' }}>USER</th>
                  <th style={{ width: '80px' }}>ROLE</th>
                  <th style={{ width: '280px' }}>ASSIGNED PROJECTS</th>
                  <th style={{ width: '60px' }}>TASKS</th>
                  <th style={{ width: '80px' }}>STATUS</th>
                  <th style={{ width: '100px' }}>JOINED</th>
                  <th style={{ width: '120px' }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className={user.status === 'Pending' ? 'pending' : ''}>
                    <td style={{ paddingLeft: '24px' }}>
                      <div className="cell-user">
                        {user.status === 'Pending' ? (
                          <div
                            className="avatar avatar-sm"
                            style={{
                              backgroundColor: '#F3F4F6',
                              border: '2px solid #D1D5DB',
                              color: '#9CA3AF',
                              fontWeight: 400,
                              fontSize: '14px',
                            }}
                          >
                            ?
                          </div>
                        ) : (
                          <div
                            className="avatar avatar-sm"
                            style={{ backgroundColor: user.avatarColor }}
                          >
                            {getInitials(user.fullName)}
                          </div>
                        )}
                        <div className="cell-user-info">
                          <span className="cell-user-name" style={user.status === 'Pending' ? { color: '#9CA3AF' } : {}}>
                            {user.status === 'Pending' ? 'Pending invite' : user.fullName}
                          </span>
                          <span className="cell-user-email">{user.email}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      {user.status === 'Pending' ? (
                        <span className="role-badge" style={{ background: '#FEF9C3', color: '#854D0E' }}>
                          Pending
                        </span>
                      ) : (
                        <span className={`role-badge ${getRoleClass(user.role)}`}>
                          {user.role}
                        </span>
                      )}
                    </td>
                    <td>
                      <div className="cell-projects">
                        {user.assignedProjects.length === 0 ? (
                          <span style={{ color: '#D1D5DB', fontSize: '12px' }}>Not assigned</span>
                        ) : (
                          <>
                            {user.assignedProjects.slice(0, 2).map((project) => (
                              <span key={project.id} className="project-tag">
                                <span
                                  className="project-tag-dot"
                                  style={{ backgroundColor: getProjectColor(project.name) }}
                                />
                                {project.name.length > 20 ? project.name.slice(0, 18) + '...' : project.name}
                              </span>
                            ))}
                            {user.assignedProjects.length > 2 && (
                              <span style={{ color: '#6366F1', fontSize: '12px' }}>
                                +{user.assignedProjects.length - 2}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className="cell-tasks" style={user.status === 'Pending' ? { color: '#D1D5DB' } : {}}>
                        {user.status === 'Pending' ? '—' : user.taskCount}
                      </span>
                    </td>
                    <td>
                      <span className={`status-badge ${getStatusClass(user.status)}`}>
                        {user.status}
                      </span>
                    </td>
                    <td>
                      <span className="cell-date" style={{ color: '#9CA3AF' }}>
                        {formatDate(user.joinedAt)}
                      </span>
                    </td>
                    <td>
                      <div className="cell-actions">
                        {user.status === 'Pending' ? (
                          <>
                            <button
                              className="action-link resend"
                              onClick={() => handleResend(user.id)}
                            >
                              Resend
                            </button>
                            <button
                              className="action-link revoke"
                              onClick={() => handleRevoke(user.id, user.email)}
                            >
                              Revoke
                            </button>
                          </>
                        ) : (
                          <>
                            <Link to={`/users/${user.id}/edit`} className="action-link edit">
                              Edit
                            </Link>
                            <button
                              className="action-link remove"
                              onClick={() => handleDelete(user.id, user.fullName)}
                            >
                              Remove
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                <tr className="table-add-row" onClick={handleAddUser}>
                  <td colSpan={7}>+ Invite a new user</td>
                </tr>
              </tbody>
            </table>
          </div>

          {stats && (
            <footer className="table-footer">
              <div className="stat-item" style={{ paddingLeft: '24px' }}>
                <span className="stat-label">Total users</span>
                <span className="stat-value">{stats.total}</span>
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
                <span className="stat-value primary">{stats.totalTasks}</span>
              </div>
            </footer>
          )}
        </>
      )}
    </div>
  );
}
