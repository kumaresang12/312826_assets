import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import type { UserCreate, UserUpdate, ProjectWithDetails } from '../types';
import { getUser, createUser, updateUser, deleteUser, listProjects } from '../api-client';
import { AVATAR_COLORS } from '../types';

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getStatusLabel(status: string): string {
  switch (status) {
    case 'on_track': return 'On track';
    case 'at_risk': return 'At risk';
    case 'overdue': return 'Overdue';
    case 'planning': return 'Planning';
    default: return status;
  }
}

function getStatusBadgeClass(status: string): string {
  switch (status) {
    case 'on_track': return 'status-on-track';
    case 'at_risk': return 'status-at-risk';
    case 'overdue': return 'status-overdue';
    case 'planning': return 'status-planning';
    default: return 'status-planning';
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

export default function UserForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'admin' | 'member'>('member');
  const [status, setStatus] = useState<'active' | 'inactive' | 'pending'>('pending');
  const [avatarColor, setAvatarColor] = useState(AVATAR_COLORS[0]);
  const [allProjects, setAllProjects] = useState<ProjectWithDetails[]>([]);
  const [assignedProjectIds, setAssignedProjectIds] = useState<string[]>([]);

  useEffect(() => {
    async function loadData() {
      try {
        // Load all projects for assignment
        const projectsRes = await listProjects({ page_size: 100 });
        setAllProjects(projectsRes.items);

        if (id) {
          const user = await getUser(id);
          setFullName(user.full_name);
          setEmail(user.email);
          setRole(user.role);
          setStatus(user.status);
          setAvatarColor(user.avatar_color);
          setAssignedProjectIds(user.assigned_projects.map(p => p.id));
        }
      } catch (err) {
        console.error('Failed to load data:', err);
        alert('Failed to load data');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [id]);

  const handleSave = async () => {
    if (!fullName.trim()) {
      alert('Full name is required');
      return;
    }
    if (!email.trim()) {
      alert('Email is required');
      return;
    }

    setSaving(true);
    try {
      const data = {
        full_name: fullName.trim(),
        email: email.trim(),
        role,
        status,
        avatar_color: avatarColor,
      };

      if (isEdit && id) {
        await updateUser(id, data as UserUpdate);
        // Note: Project assignments would need to be updated via project API in a real app
      } else {
        await createUser(data as UserCreate);
      }
      navigate('/users');
    } catch (err: unknown) {
      console.error('Failed to save user:', err);
      const message = err instanceof Error ? err.message : 'Failed to save user';
      alert(message);
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    if (!id) return;
    if (!confirm('Are you sure you want to remove this user? This will revoke access and unassign all projects.')) {
      return;
    }
    try {
      await deleteUser(id);
      navigate('/users');
    } catch (err) {
      console.error('Failed to remove user:', err);
      alert('Failed to remove user');
    }
  };

  const toggleProject = (projectId: string) => {
    if (assignedProjectIds.includes(projectId)) {
      setAssignedProjectIds(assignedProjectIds.filter(id => id !== projectId));
    } else {
      setAssignedProjectIds([...assignedProjectIds, projectId]);
    }
  };

  const assignedProjects = allProjects.filter(p => assignedProjectIds.includes(p.id));
  const totalAssignedTasks = assignedProjects.reduce((sum, p) => sum + p.total_tasks, 0);

  if (loading) {
    return (
      <div className="form-page">
        <div className="card" style={{ padding: 40, textAlign: 'center' }}>Loading...</div>
      </div>
    );
  }

  return (
    <div className="form-page">
      <div className="form-main">
        <div className="card">
          <h2 className="card-title">User details</h2>

          <div className="form-group">
            <label className="form-label">
              Full name <span className="required">*</span>
            </label>
            <input
              type="text"
              className="form-input"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter full name"
              maxLength={100}
            />
          </div>

          <div className="form-group">
            <label className="form-label">
              Email <span className="required">*</span>
            </label>
            <input
              type="email"
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter email address"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Role</label>
            <div style={{ display: 'flex', gap: 16 }}>
              <button
                className={`btn ${role === 'admin' ? '' : 'btn-secondary'}`}
                style={{
                  flex: 1,
                  background: role === 'admin' ? 'var(--color-primary-bg)' : undefined,
                  color: role === 'admin' ? 'var(--color-primary-dark)' : undefined,
                  border: role === 'admin' ? '2px solid var(--color-primary)' : '2px solid var(--color-gray-200)',
                }}
                onClick={() => setRole('admin')}
              >
                Admin
              </button>
              <button
                className={`btn ${role === 'member' ? '' : 'btn-secondary'}`}
                style={{
                  flex: 1,
                  background: role === 'member' ? 'var(--color-primary-bg)' : undefined,
                  color: role === 'member' ? 'var(--color-primary-dark)' : undefined,
                  border: role === 'member' ? '2px solid var(--color-primary)' : '2px solid var(--color-gray-200)',
                }}
                onClick={() => setRole('member')}
              >
                Member
              </button>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={status}
              onChange={(e) => setStatus(e.target.value as typeof status)}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="pending">Pending</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Avatar color</label>
            <div className="color-picker">
              {AVATAR_COLORS.map((color) => (
                <div
                  key={color}
                  className={`color-option ${avatarColor === color ? 'selected' : ''}`}
                  style={{ backgroundColor: color }}
                  onClick={() => setAvatarColor(color)}
                />
              ))}
            </div>
          </div>

          {isEdit && (
            <div className="remove-section">
              <div className="remove-title">Remove user</div>
              <div className="remove-text">
                This will revoke access and unassign all projects.
              </div>
              <button className="btn btn-danger" onClick={handleRemove}>
                Remove
              </button>
            </div>
          )}

          <div className="form-actions">
            <Link to="/users" className="btn btn-secondary">
              Cancel
            </Link>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : 'Save user'}
            </button>
          </div>
        </div>
      </div>

      <div className="form-sidebar">
        <div className="card">
          <div className="assign-panel">
            <div className="assign-header">
              <h3 className="card-title" style={{ margin: 0 }}>Assign projects</h3>
              <span className="assign-count">
                {assignedProjectIds.length} of {allProjects.length} assigned
              </span>
            </div>

            <div className="assign-list">
              {allProjects.map((project) => {
                const isAssigned = assignedProjectIds.includes(project.id);
                return (
                  <div
                    key={project.id}
                    className={`assign-item ${isAssigned ? 'selected' : ''}`}
                    onClick={() => toggleProject(project.id)}
                  >
                    <input
                      type="checkbox"
                      className="assign-checkbox"
                      checked={isAssigned}
                      onChange={() => toggleProject(project.id)}
                    />
                    <div
                      className="project-chip-dot"
                      style={{ backgroundColor: getProjectDotColor(project.status), width: 14, height: 14, borderRadius: 4 }}
                    />
                    <div className="assign-details">
                      <div className="assign-project-name">{project.name}</div>
                      <div className="assign-project-info">
                        <span className={`status-badge ${getStatusBadgeClass(project.status)}`} style={{ fontSize: 11, padding: '2px 6px' }}>
                          {getStatusLabel(project.status)}
                        </span>
                        <span>{formatDate(project.due_date)}</span>
                        <span>{project.completed_tasks}/{project.total_tasks} tasks</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="assign-summary">
              <div className="assign-summary-row">
                <span>Assigned to</span>
                <span style={{ fontWeight: 700, color: 'var(--color-gray-800)' }}>
                  {assignedProjects.length > 0 
                    ? assignedProjects.map(p => p.name).join(', ')
                    : 'None'}
                </span>
              </div>
              <div className="assign-summary-row">
                <span>Total tasks assigned</span>
                <span style={{ fontSize: 'var(--font-size-4xl)', fontWeight: 700, color: 'var(--color-primary)' }}>
                  {totalAssignedTasks}
                </span>
              </div>
            </div>
          </div>

          <div className="form-actions">
            <Link to="/users" className="btn btn-secondary">
              Cancel
            </Link>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
