import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { getUsers, deleteUser, resendInvite, revokeInvite } from '../api-client';
import type { UserListItem, UsersSummary, UserRole, UserStatus } from '../types';

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

function ConfirmDialog({ title, message, confirmLabel = 'Delete', onConfirm, onCancel }: ConfirmDialogProps) {
  return (
    <div className="dialog-overlay" onClick={onCancel}>
      <div className="dialog" onClick={e => e.stopPropagation()}>
        <h2 className="dialog-title">{title}</h2>
        <p className="dialog-message">{message}</p>
        <div className="dialog-actions">
          <button className="btn btn-secondary btn-md" onClick={onCancel}>
            Cancel
          </button>
          <button className="btn btn-danger btn-md" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function getRoleClass(role: UserRole): string {
  return role === 'admin' ? 'admin' : 'member';
}

function getRoleLabel(role: UserRole): string {
  return role === 'admin' ? 'Admin' : 'Member';
}

function getStatusClass(status: UserStatus): string {
  return status === 'active' ? 'active' : 'pending';
}

function getStatusLabel(status: UserStatus): string {
  return status === 'active' ? 'Active' : 'Pending';
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

export default function UsersList() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserListItem[]>([]);
  const [summary, setSummary] = useState<UsersSummary | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<UserListItem | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<UserListItem | null>(null);

  const loadUsers = useCallback(async (searchTerm?: string) => {
    try {
      const response = await getUsers(searchTerm);
      setUsers(response.data);
      setSummary(response.meta);
    } catch (error) {
      console.error('Failed to load users:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    const debounce = setTimeout(() => {
      loadUsers(search || undefined);
    }, 300);
    return () => clearTimeout(debounce);
  }, [search, loadUsers]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteUser(deleteTarget.id);
      setDeleteTarget(null);
      loadUsers(search || undefined);
    } catch (error) {
      console.error('Failed to delete user:', error);
    }
  };

  const handleResend = async (user: UserListItem) => {
    try {
      await resendInvite(user.id);
      // Could show a success toast here
    } catch (error) {
      console.error('Failed to resend invite:', error);
    }
  };

  const handleRevoke = async () => {
    if (!revokeTarget) return;
    try {
      await revokeInvite(revokeTarget.id);
      setRevokeTarget(null);
      loadUsers(search || undefined);
    } catch (error) {
      console.error('Failed to revoke invite:', error);
    }
  };

  const MAX_VISIBLE_PROJECTS = 2;

  return (
    <>
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">Users</h1>
        </div>
        <div className="page-header-right">
          <div className="search-input">
            <Search size={14} className="search-icon" />
            <input
              type="text"
              placeholder="🔍 Search users…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button 
            className="btn btn-primary btn-md"
            onClick={() => navigate('/users/new')}
          >
            + Add user
          </button>
        </div>
      </div>

      <div className="page-content">
        <div className="data-table-container">
          {loading ? (
            <div className="loading">
              <div className="loading-spinner" />
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '20%' }}>USER</th>
                  <th style={{ width: '10%' }}>ROLE</th>
                  <th style={{ width: '25%' }}>ASSIGNED PROJECTS</th>
                  <th style={{ width: '8%' }}>TASKS</th>
                  <th style={{ width: '10%' }}>STATUS</th>
                  <th style={{ width: '12%' }}>JOINED</th>
                  <th style={{ width: '15%' }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr 
                    key={user.id} 
                    className={user.status === 'pending' ? 'pending-row' : ''}
                  >
                    <td>
                      <div className="user-cell">
                        {user.status === 'pending' ? (
                          <div className="avatar avatar-sm pending">?</div>
                        ) : (
                          <div 
                            className="avatar avatar-sm"
                            style={{ backgroundColor: user.avatar_color }}
                          >
                            {user.initials}
                          </div>
                        )}
                        <div className="user-cell-info">
                          <span className={`user-cell-name ${user.status === 'pending' ? 'pending' : ''}`}>
                            {user.status === 'pending' ? 'Pending invite' : user.full_name}
                          </span>
                          <span className="user-cell-email">{user.email}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      {user.status === 'pending' ? (
                        <span className="status-badge pending">Pending</span>
                      ) : (
                        <span className={`role-badge ${getRoleClass(user.role)}`}>
                          {getRoleLabel(user.role)}
                        </span>
                      )}
                    </td>
                    <td>
                      {user.assigned_projects.length === 0 ? (
                        <span className="not-assigned">Not assigned</span>
                      ) : (
                        <div className="project-tags">
                          {user.assigned_projects.slice(0, MAX_VISIBLE_PROJECTS).map((project) => (
                            <span key={project.id} className="project-tag">
                              <span 
                                className="project-tag-dot" 
                                style={{ backgroundColor: project.color }}
                              />
                              {project.name.length > 16 ? project.name.substring(0, 16) + '…' : project.name}
                            </span>
                          ))}
                          {user.assigned_projects.length > MAX_VISIBLE_PROJECTS && (
                            <span className="project-overflow">
                              +{user.assigned_projects.length - MAX_VISIBLE_PROJECTS}
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td style={{ color: user.status === 'pending' ? '#D1D5DB' : '#6B7280' }}>
                      {user.status === 'pending' ? '—' : user.task_count}
                    </td>
                    <td>
                      <span className={`status-badge ${getStatusClass(user.status)}`}>
                        {getStatusLabel(user.status)}
                      </span>
                    </td>
                    <td style={{ color: '#9CA3AF' }}>
                      {formatDate(user.joined_at)}
                    </td>
                    <td>
                      <div className="actions-cell">
                        {user.status === 'pending' ? (
                          <>
                            <span 
                              className="action-link resend"
                              onClick={() => handleResend(user)}
                            >
                              Resend
                            </span>
                            <span 
                              className="action-link revoke"
                              onClick={() => setRevokeTarget(user)}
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
                              onClick={() => setDeleteTarget(user)}
                            >
                              Remove
                            </span>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                <tr 
                  className="add-row"
                  onClick={() => navigate('/users/new')}
                >
                  <td colSpan={7}>+ Invite a new user</td>
                </tr>
              </tbody>
            </table>
          )}
        </div>
      </div>

      {summary && (
        <div className="summary-footer">
          <div className="summary-item">
            <span className="summary-label">Total users</span>
            <span className="summary-value">{summary.total_users}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Admins</span>
            <span className="summary-value admins">{summary.admins}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Members</span>
            <span className="summary-value members">{summary.members}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Active</span>
            <span className="summary-value active">{summary.active}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Pending</span>
            <span className="summary-value pending">{summary.pending}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Total tasks</span>
            <span className="summary-value primary">{summary.total_tasks}</span>
          </div>
        </div>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Remove User"
          message={`Are you sure you want to remove "${deleteTarget.full_name}"? This will revoke their access and unassign them from all projects.`}
          confirmLabel="Remove"
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {revokeTarget && (
        <ConfirmDialog
          title="Revoke Invitation"
          message={`Are you sure you want to revoke the invitation for "${revokeTarget.email}"?`}
          confirmLabel="Revoke"
          onConfirm={handleRevoke}
          onCancel={() => setRevokeTarget(null)}
        />
      )}
    </>
  );
}
