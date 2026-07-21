import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import type { UserWithProjects, UserStats } from '../types';
import { getUsers, getUserStats, deleteUser, resendInvite, revokeInvite } from '../api-client';
import ConfirmModal from './ConfirmModal';

// Status display mapping
const statusDisplay: Record<string, string> = {
  active: 'Active',
  pending: 'Pending',
  inactive: 'Inactive',
};

// Role display mapping
const roleDisplay: Record<string, string> = {
  admin: 'Admin',
  member: 'Member',
};

// Project colors for tags
const projectColors: Record<string, string> = {
  'Website Redesign': '#6366F1',
  'Mobile App v2': '#F472B6',
  'Q3 Marketing': '#34D399',
  'Brand Refresh': '#FBBF24',
  'API Integration': '#60A5FA',
  'Customer Portal': '#A78BFA',
  'Data Analytics': '#F97316',
  'Onboarding Revamp': '#10B981',
  'Security Audit': '#EF4444',
  'Internal Tools': '#8B5CF6',
};

function getProjectColor(projectName: string): string {
  // Check if any key is contained in the project name
  for (const [key, color] of Object.entries(projectColors)) {
    if (projectName.toLowerCase().includes(key.toLowerCase().split(' ')[0])) {
      return color;
    }
  }
  // Fallback to hash-based color
  const hash = projectName.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return Object.values(projectColors)[hash % Object.values(projectColors).length];
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function UsersPage() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserWithProjects[]>([]);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<UserWithProjects | null>(null);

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
        getUserStats(),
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

  async function handleDelete() {
    if (!userToDelete) return;
    try {
      await deleteUser(userToDelete.id);
      setDeleteModalOpen(false);
      setUserToDelete(null);
      loadData();
    } catch (error) {
      console.error('Failed to delete user:', error);
    }
  }

  async function handleResend(user: UserWithProjects) {
    try {
      await resendInvite(user.id);
      alert('Invitation resent successfully');
    } catch (error) {
      console.error('Failed to resend invite:', error);
    }
  }

  async function handleRevoke(user: UserWithProjects) {
    try {
      await revokeInvite(user.id);
      loadData();
    } catch (error) {
      console.error('Failed to revoke invite:', error);
    }
  }

  function openDeleteModal(user: UserWithProjects) {
    setUserToDelete(user);
    setDeleteModalOpen(true);
  }

  if (loading) {
    return <div className="loading-state">Loading...</div>;
  }

  return (
    <>
      {/* Header */}
      <header className="page-header">
        <h1 className="page-title">Users</h1>
        <div className="page-actions">
          <div className="search-input">
            <Search size={12} className="search-icon" />
            <input
              type="text"
              placeholder="🔍 Search users…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Link to="/users/new" className="btn btn-primary">
            + Add user
          </Link>
        </div>
      </header>

      {/* Table */}
      <div className="data-table-container">
        {/* Table Header */}
        <div
          className="data-table-header"
          style={{
            gridTemplateColumns: '200px 80px 280px 60px 80px 100px 120px',
          }}
        >
          <div className="data-table-header-cell">USER</div>
          <div className="data-table-header-cell">ROLE</div>
          <div className="data-table-header-cell">ASSIGNED PROJECTS</div>
          <div className="data-table-header-cell">TASKS</div>
          <div className="data-table-header-cell">STATUS</div>
          <div className="data-table-header-cell">JOINED</div>
          <div className="data-table-header-cell">ACTIONS</div>
        </div>

        {/* Table Body */}
        <div className="data-table-body">
          {users.map((user) => {
            const isPending = user.status === 'pending';
            return (
              <div
                key={user.id}
                className={`data-table-row ${isPending ? 'pending-row' : ''}`}
                style={{
                  gridTemplateColumns: '200px 80px 280px 60px 80px 100px 120px',
                }}
              >
                {/* User */}
                <div className="data-table-cell">
                  <div className={`user-cell ${isPending ? 'pending' : ''}`}>
                    <div
                      className="user-avatar"
                      style={{ backgroundColor: isPending ? 'transparent' : user.avatar_color }}
                    >
                      {isPending ? '?' : user.initials}
                    </div>
                    <div className="user-info">
                      <div className="user-name">
                        {isPending ? 'Pending invite' : user.full_name}
                      </div>
                      <div className="user-email">{user.email}</div>
                    </div>
                  </div>
                </div>

                {/* Role */}
                <div className="data-table-cell">
                  {isPending ? (
                    <span className="status-badge pending">Pending</span>
                  ) : (
                    <span className={`role-badge ${user.role}`}>
                      {roleDisplay[user.role]}
                    </span>
                  )}
                </div>

                {/* Assigned Projects */}
                <div className="data-table-cell">
                  {user.assigned_projects.length === 0 ? (
                    <span className="not-assigned">Not assigned</span>
                  ) : (
                    <div className="assigned-projects">
                      {user.assigned_projects.slice(0, 2).map((project) => (
                        <span key={project.id} className="project-tag">
                          <span
                            className="project-tag-dot"
                            style={{ backgroundColor: getProjectColor(project.name) }}
                          />
                          {project.name.length > 15
                            ? project.name.substring(0, 15) + '…'
                            : project.name}
                        </span>
                      ))}
                      {user.assigned_projects.length > 2 && (
                        <span className="project-tag-overflow">
                          +{user.assigned_projects.length - 2}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Tasks */}
                <div className="data-table-cell muted">
                  {isPending ? '—' : user.task_count}
                </div>

                {/* Status */}
                <div className="data-table-cell">
                  <span className={`status-badge ${user.status}`}>
                    {statusDisplay[user.status]}
                  </span>
                </div>

                {/* Joined */}
                <div className="data-table-cell date">
                  {formatDate(user.joined_at)}
                </div>

                {/* Actions */}
                <div className="data-table-cell actions">
                  {isPending ? (
                    <>
                      <button
                        className="btn-text muted"
                        onClick={() => handleResend(user)}
                      >
                        Resend
                      </button>
                      <button
                        className="btn-text danger"
                        onClick={() => handleRevoke(user)}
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
                        onClick={() => openDeleteModal(user)}
                      >
                        Remove
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}

          {/* Add user row */}
          <div className="data-table-empty-row">
            + Invite a new user
          </div>
        </div>
      </div>

      {/* Stats Footer */}
      {stats && (
        <footer className="stats-footer">
          <div className="stat-item">
            <span className="stat-label">Total users</span>
            <span className="stat-value">{stats.total}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Admins</span>
            <span className="stat-value admin">{stats.admins}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Members</span>
            <span className="stat-value">{stats.members}</span>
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
        </footer>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModalOpen}
        title="Remove User"
        message={`Are you sure you want to remove "${userToDelete?.full_name}"? This will revoke access and unassign all projects.`}
        confirmText="Remove"
        onConfirm={handleDelete}
        onCancel={() => {
          setDeleteModalOpen(false);
          setUserToDelete(null);
        }}
      />
    </>
  );
}
