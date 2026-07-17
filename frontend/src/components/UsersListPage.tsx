import { useState, useEffect, useCallback } from 'react';
import { Link, NavLink } from 'react-router-dom';
import type { UserListItem, UserListResponse } from '../types';
import { list_users, remove_user, resend_user_invitation, revoke_user_invitation } from '../api-client';

function UsersListPage() {
  const [users, setUsers] = useState<UserListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const response: UserListResponse = await list_users();
      setUsers(response.items);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleRemoveUser = async (userId: string) => {
    if (!window.confirm(`Remove this user? This will revoke access and unassign all projects.`)) {
      return;
    }
    try {
      await remove_user(userId);
      setUsers(users.filter(u => u.id !== userId));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to remove user');
    }
  };

  const handleResendInvite = async (userId: string) => {
    try {
      await resend_user_invitation(userId);
      alert('Invitation resent successfully');
      fetchUsers();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to resend invitation');
    }
  };

  const handleRevokeInvite = async (userId: string) => {
    if (!window.confirm('Revoke this invitation?')) {
      return;
    }
    try {
      await revoke_user_invitation(userId);
      setUsers(users.filter(u => u.id !== userId));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to revoke invitation');
    }
  };

  const getInitials = (fullName: string | null, email: string): string => {
    if (fullName) {
      const parts = fullName.trim().split(' ');
      if (parts.length >= 2) {
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
      }
      return fullName.substring(0, 2).toUpperCase();
    }
    return email.substring(0, 2).toUpperCase();
  };

  const formatDate = (dateString: string | null): string => {
    if (!dateString) return '—';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatInvitedDate = (dateString: string | null): string => {
    if (!dateString) return '—';
    const date = new Date(dateString);
    return `Invited ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
  };

  const getRoleBadgeClass = (role: string): string => {
    return role === 'admin' ? 'role-badge-admin' : 'role-badge-member';
  };

  const getStatusBadgeClass = (status: string): string => {
    switch (status) {
      case 'active':
        return 'user-status-active';
      case 'pending':
        return 'user-status-pending';
      case 'inactive':
        return 'user-status-inactive';
      default:
        return '';
    }
  };

  const getStatusLabel = (status: string): string => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  const getRoleLabel = (role: string): string => {
    return role.charAt(0).toUpperCase() + role.slice(1);
  };

  // For demo purposes, assume first user is "You"
  const currentUserId = users.length > 0 ? users[0].id : null;

  return (
    <div className="app">
      <header className="header">
        <nav className="header-nav">
          <NavLink to="/projects" className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}>
            Projects
          </NavLink>
          <NavLink to="/users" className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}>
            Users
          </NavLink>
        </nav>
        <Link to="/users/invite" className="btn btn-primary users-add-btn">
          + Add user
        </Link>
      </header>

      <main className="main-content">
        {loading && <div className="loading">Loading users...</div>}
        {error && <div className="form-error">{error}</div>}
        
        {!loading && !error && (
          <div className="users-table-container">
            <div className="users-table-header">
              <div className="users-header-cell users-col-user">USER</div>
              <div className="users-header-cell users-col-role">ROLE</div>
              <div className="users-header-cell users-col-projects">ASSIGNED PROJECTS</div>
              <div className="users-header-cell users-col-tasks">TASKS</div>
              <div className="users-header-cell users-col-status">STATUS</div>
              <div className="users-header-cell users-col-joined">JOINED</div>
              <div className="users-header-cell users-col-actions">ACTIONS</div>
            </div>

            {users.length === 0 ? (
              <div className="empty-state">
                <p>Invite team members to collaborate.</p>
                <Link to="/users/invite" className="btn btn-primary">
                  + Add user
                </Link>
              </div>
            ) : (
              <>
                {users.map((user) => (
                  <div 
                    key={user.id} 
                    className={`users-table-row ${user.status === 'pending' ? 'users-row-pending' : ''}`}
                  >
                    <div className="users-cell users-col-user">
                      <div className="user-info">
                        {user.status === 'pending' ? (
                          <div className="user-avatar-pending">
                            <span>?</span>
                          </div>
                        ) : (
                          <div 
                            className="user-avatar" 
                            style={{ backgroundColor: user.avatar_color || '#6366F1' }}
                          >
                            {getInitials(user.full_name, user.email)}
                          </div>
                        )}
                        <div className="user-details">
                          <div className="user-name-row">
                            {user.status === 'pending' ? (
                              <span className="user-name-pending">Pending invite</span>
                            ) : (
                              <span className="user-name">{user.full_name || user.email.split('@')[0]}</span>
                            )}
                            {user.id === currentUserId && user.status !== 'pending' && (
                              <span className="you-badge">You</span>
                            )}
                          </div>
                          <div className="user-email">{user.email}</div>
                        </div>
                      </div>
                    </div>

                    <div className="users-cell users-col-role">
                      {user.status === 'pending' ? (
                        <span className={`role-badge ${getRoleBadgeClass(user.role)} role-badge-pending-style`}>
                          {getRoleLabel(user.role)}
                        </span>
                      ) : (
                        <span className={`role-badge ${getRoleBadgeClass(user.role)}`}>
                          {getRoleLabel(user.role)}
                        </span>
                      )}
                    </div>

                    <div className="users-cell users-col-projects">
                      {user.status === 'pending' && user.assigned_projects.length === 0 ? (
                        <span className="no-projects">Not assigned yet</span>
                      ) : (
                        <div className="assigned-projects">
                          {user.assigned_projects.slice(0, 2).map((project, idx) => (
                            <span key={project.id} className="project-tag">
                              <span className="project-dot" style={{ backgroundColor: getProjectColor(idx) }} />
                              {project.name}
                            </span>
                          ))}
                          {user.assigned_projects.length > 2 && (
                            <span className="more-projects">+{user.assigned_projects.length - 2} more</span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="users-cell users-col-tasks">
                      <span className={user.status === 'pending' ? 'tasks-muted' : 'tasks-count'}>
                        {user.status === 'pending' && user.task_count === 0 ? '—' : user.task_count}
                      </span>
                    </div>

                    <div className="users-cell users-col-status">
                      <span className={`user-status-badge ${getStatusBadgeClass(user.status)}`}>
                        {getStatusLabel(user.status)}
                      </span>
                    </div>

                    <div className="users-cell users-col-joined">
                      <span className={user.status === 'pending' ? 'joined-muted' : 'joined-date'}>
                        {user.status === 'pending' 
                          ? formatInvitedDate(user.invitation_sent_at)
                          : formatDate(user.joined_at)
                        }
                      </span>
                    </div>

                    <div className="users-cell users-col-actions">
                      {user.status === 'pending' ? (
                        <>
                          <button 
                            className="action-link resend"
                            onClick={() => handleResendInvite(user.id)}
                          >
                            Resend
                          </button>
                          <button 
                            className="action-link delete"
                            onClick={() => handleRevokeInvite(user.id)}
                          >
                            Revoke
                          </button>
                        </>
                      ) : (
                        <>
                          <Link to={`/users/${user.id}`} className="action-link edit">
                            Edit
                          </Link>
                          <button 
                            className="action-link delete"
                            onClick={() => handleRemoveUser(user.id)}
                          >
                            Remove
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}

                <div className="users-add-row">
                  <Link to="/users/invite" className="add-user-text">
                    + Invite a new user
                  </Link>
                </div>
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

// Helper function to get project indicator colors based on index
function getProjectColor(index: number): string {
  const colors = ['#6366F1', '#FBBF24', '#F472B6', '#34D399', '#EF4444'];
  return colors[index % colors.length];
}

export default UsersListPage;