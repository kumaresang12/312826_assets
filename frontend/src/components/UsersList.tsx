import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Plus, Edit, Trash2, Mail, RefreshCw } from 'lucide-react';
import { getUsers, getUsersSummary, deleteUser } from '../api-client';
import type { User, UsersSummary, UserRole, UserStatus } from '../types';

function getRoleBadgeClass(role: UserRole): string {
  return role === 'Admin' ? 'badge-primary' : 'badge-gray';
}

function getStatusClass(status: UserStatus): string {
  return status === 'Active' ? 'badge-success' : 'badge-warning';
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function UsersList() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [summary, setSummary] = useState<UsersSummary | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [search]);

  async function loadData() {
    setLoading(true);
    try {
      const [usersData, summaryData] = await Promise.all([
        getUsers(search || undefined),
        getUsersSummary(),
      ]);
      setUsers(usersData);
      setSummary(summaryData);
    } catch (error) {
      console.error('Failed to load users:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteUser(id);
      setDeleteConfirm(null);
      loadData();
    } catch (error) {
      console.error('Failed to delete user:', error);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">Users</h1>
            <p className="page-subtitle">Manage workspace users and their access</p>
          </div>
          <Link to="/users/new" className="btn btn-primary">
            <Plus size={16} />
            Add user
          </Link>
        </div>
      </div>

      <div className="card">
        <div className="card-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div className="search-input-wrapper" style={{ width: '300px' }}>
            <Search />
            <input
              type="text"
              className="form-input search-input"
              placeholder="Search users…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Assigned Projects</th>
                <th>Tasks</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '2rem' }}>
                    <span className="loading-spinner"></span>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-gray-500)' }}>
                    No users found
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                        <div
                          className="avatar avatar-md"
                          style={{ backgroundColor: user.avatar_color }}
                        >
                          {user.status === 'Pending' ? '?' : user.initials}
                        </div>
                        <div>
                          <div style={{ fontWeight: 500, color: 'var(--color-gray-900)' }}>
                            {user.status === 'Pending' ? 'Pending invite' : user.name}
                          </div>
                          <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)' }}>
                            {user.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${getRoleBadgeClass(user.role)}`}>
                        {user.role}
                      </span>
                    </td>
                    <td>
                      {user.assigned_projects.length === 0 ? (
                        <span style={{ color: 'var(--color-gray-400)' }}>—</span>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)', flexWrap: 'wrap' }}>
                          {user.assigned_projects.slice(0, 2).map((project) => (
                            <span key={project.id} className="badge badge-gray" style={{ fontSize: 'var(--font-size-xs)' }}>
                              {project.name}
                            </span>
                          ))}
                          {user.assigned_projects.length > 2 && (
                            <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)' }}>
                              +{user.assigned_projects.length - 2}
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td>{user.task_count}</td>
                    <td>
                      <span className={`badge ${getStatusClass(user.status)}`}>
                        {user.status}
                      </span>
                    </td>
                    <td>{formatDate(user.joined_at)}</td>
                    <td>
                      {user.status === 'Pending' ? (
                        <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                          <button className="btn btn-ghost btn-sm">
                            <RefreshCw size={14} />
                            Resend
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            style={{ color: 'var(--color-danger)' }}
                            onClick={() => setDeleteConfirm(user.id)}
                          >
                            <Mail size={14} />
                            Revoke
                          </button>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => navigate(`/users/${user.id}/edit`)}
                          >
                            <Edit size={14} />
                            Edit
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            style={{ color: 'var(--color-danger)' }}
                            onClick={() => setDeleteConfirm(user.id)}
                          >
                            <Trash2 size={14} />
                            Remove
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <div
            className="table-add-row"
            onClick={() => navigate('/users/new')}
            style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}
          >
            <Plus size={16} />
            Invite a new user
          </div>
        </div>

        {summary && (
          <div className="table-footer">
            <span>
              Total users: <strong>{summary.total}</strong> • 
              {summary.admins} admins • 
              {summary.members} members • 
              {summary.pending} pending
            </span>
            <span>Total tasks: <strong>{summary.total_tasks}</strong></span>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Remove User</h3>
              <button className="modal-close" onClick={() => setDeleteConfirm(null)}>×</button>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to remove this user? This will revoke their access and unassign them from all projects.</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setDeleteConfirm(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={() => handleDelete(deleteConfirm)}>Remove</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
