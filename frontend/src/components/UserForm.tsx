import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { getUser, getProjects, createUser, updateUser, deleteUser } from '../api-client';
import type { UserCreate, UserUpdate, UserRole, UserStatus, Project, ProjectStatus } from '../types';

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

function ConfirmDialog({ title, message, confirmLabel = 'Remove', onConfirm, onCancel }: ConfirmDialogProps) {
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

const AVATAR_COLORS = [
  '#818CF8', // Purple
  '#F472B6', // Pink
  '#34D399', // Green
  '#FBBF24', // Yellow
  '#60A5FA', // Blue
  '#F87171', // Red
];

function getStatusClass(status: ProjectStatus): string {
  switch (status) {
    case 'on_track': return 'on-track';
    case 'at_risk': return 'at-risk';
    case 'overdue': return 'overdue';
    case 'planning': return 'planning';
    default: return '';
  }
}

function getStatusLabel(status: ProjectStatus): string {
  switch (status) {
    case 'on_track': return 'On track';
    case 'at_risk': return 'At risk';
    case 'overdue': return 'Overdue';
    case 'planning': return 'Planning';
    default: return status;
  }
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

export default function UserForm() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('member');
  const [status, setStatus] = useState<UserStatus>('active');
  const [avatarColor, setAvatarColor] = useState(AVATAR_COLORS[0]);
  const [projectIds, setProjectIds] = useState<string[]>([]);

  const loadData = useCallback(async () => {
    try {
      const projectsResponse = await getProjects();
      setProjects(projectsResponse.data);

      if (id) {
        const user = await getUser(id);
        setFullName(user.full_name);
        setEmail(user.email);
        setRole(user.role);
        setStatus(user.status);
        setAvatarColor(user.avatar_color);
        setProjectIds(user.assigned_projects.map(p => p.id));
      }
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) return;

    setSaving(true);
    try {
      if (isEdit && id) {
        const payload: UserUpdate = {
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          role,
          status,
          avatar_color: avatarColor,
          project_ids: projectIds
        };
        await updateUser(id, payload);
      } else {
        const payload: UserCreate = {
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          role,
          status,
          avatar_color: avatarColor,
          project_ids: projectIds
        };
        await createUser(payload);
      }
      navigate('/users');
    } catch (error) {
      console.error('Failed to save user:', error);
      alert(error instanceof Error ? error.message : 'Failed to save user');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    try {
      await deleteUser(id);
      navigate('/users');
    } catch (error) {
      console.error('Failed to delete user:', error);
    }
  };

  const toggleProject = (projectId: string) => {
    setProjectIds(prev => 
      prev.includes(projectId) 
        ? prev.filter(id => id !== projectId)
        : [...prev, projectId]
    );
  };

  const getAssignedProjectNames = () => {
    return projects
      .filter(p => projectIds.includes(p.id))
      .map(p => p.name)
      .join(', ');
  };

  const getTotalTasksAssigned = () => {
    return projects
      .filter(p => projectIds.includes(p.id))
      .reduce((sum, p) => sum + p.task_stats.total, 0);
  };

  if (loading) {
    return (
      <div className="form-page">
        <div className="loading">
          <div className="loading-spinner" />
        </div>
      </div>
    );
  }

  return (
    <div className="form-page">
      <div className="form-header">
        <div className="breadcrumb">
          <Link to="/users" className="breadcrumb-link">Users</Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">
            {isEdit ? 'Edit user' : 'Add user'}
          </span>
        </div>
        <div className="form-tabs">
          <div className={`form-tab ${!isEdit ? 'active' : ''}`}>Add</div>
          <div className={`form-tab ${isEdit ? 'active' : ''}`}>Edit</div>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-container">
          {/* Left column - User details */}
          <div className="form-card" style={{ width: '560px' }}>
            <div className="form-card-header">
              <h2 className="form-card-title">User details</h2>
            </div>
            
            <div className="form-card-body">
              <div className="form-group">
                <label className="form-label">Full name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter full name"
                  maxLength={50}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className="form-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter email address"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Role</label>
                <div className="role-toggle">
                  <div
                    className={`role-toggle-option ${role === 'admin' ? 'active' : ''}`}
                    onClick={() => setRole('admin')}
                  >
                    Admin
                  </div>
                  <div
                    className={`role-toggle-option ${role === 'member' ? 'active' : ''}`}
                    onClick={() => setRole('member')}
                  >
                    Member
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as UserStatus)}
                >
                  <option value="active">Active</option>
                  <option value="pending">Pending</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Avatar color</label>
                <div className="avatar-color-picker">
                  {AVATAR_COLORS.map((color) => (
                    <div
                      key={color}
                      className={`avatar-color-option ${avatarColor === color ? 'selected' : ''}`}
                      style={{ backgroundColor: color }}
                      onClick={() => setAvatarColor(color)}
                    />
                  ))}
                </div>
              </div>

              {isEdit && (
                <div className="form-group">
                  <div className="danger-zone">
                    <div className="danger-zone-content">
                      <div className="danger-zone-title">Remove user</div>
                      <div className="danger-zone-description">
                        This will revoke access and unassign all projects.
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => setShowDeleteConfirm(true)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="form-card-footer">
              <button
                type="button"
                className="btn btn-secondary btn-md"
                onClick={() => navigate('/users')}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-md"
                disabled={saving || !fullName.trim() || !email.trim()}
              >
                {saving ? 'Saving...' : 'Save user'}
              </button>
            </div>
          </div>

          {/* Right column - Project assignment */}
          <div className="form-card" style={{ flex: 1 }}>
            <div className="project-assignment-header">
              <h2 className="form-card-title">Assign projects</h2>
              <span className="assignment-count">
                {projectIds.length} of {projects.length} assigned
              </span>
            </div>
            
            <div className="project-assignment-list">
              {projects.map((project) => {
                const isSelected = projectIds.includes(project.id);
                return (
                  <div
                    key={project.id}
                    className={`project-assignment-item ${isSelected ? 'selected' : ''}`}
                    onClick={() => toggleProject(project.id)}
                  >
                    <div className={`project-assignment-checkbox ${isSelected ? 'checked' : 'unchecked'}`}>
                      {isSelected && <Check size={10} color="white" />}
                    </div>
                    <div className="project-assignment-info">
                      <span className="project-assignment-name">{project.name}</span>
                      <span className={`status-badge ${getStatusClass(project.status)} project-assignment-status`}>
                        {getStatusLabel(project.status)}
                      </span>
                      <span className="project-assignment-date">{formatDate(project.due_date)}</span>
                      <span className="project-assignment-tasks">
                        {project.task_stats.completed}/{project.task_stats.total} tasks
                      </span>
                    </div>
                    <div className={`project-assignment-toggle ${isSelected ? 'on' : 'off'}`}>
                      <div className="project-assignment-toggle-thumb" />
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={{ padding: '16px 24px', borderTop: '1px solid #E5E7EB' }}>
              <div className="assignment-summary">
                <div className="assignment-summary-left">
                  <span className="assignment-summary-label">Assigned to</span>
                  <span className="assignment-summary-value">
                    {projectIds.length > 0 ? getAssignedProjectNames() : 'No projects assigned'}
                  </span>
                </div>
                <div className="assignment-summary-right">
                  <span className="assignment-summary-label">Total tasks assigned</span>
                  <span className="assignment-summary-total">{getTotalTasksAssigned()}</span>
                </div>
              </div>
            </div>

            <div className="form-card-footer">
              <button
                type="button"
                className="btn btn-secondary btn-md"
                onClick={() => navigate('/users')}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-md"
                disabled={saving || !fullName.trim() || !email.trim()}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      </form>

      {showDeleteConfirm && (
        <ConfirmDialog
          title="Remove User"
          message={`Are you sure you want to remove "${fullName}"? This will revoke their access and unassign them from all projects.`}
          confirmLabel="Remove"
          onConfirm={handleDelete}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      )}
    </div>
  );
}
