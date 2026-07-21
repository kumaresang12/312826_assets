import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import type { UserWithProjects, UserCreate, UserUpdate, ProjectAssignment, UserRole, UserStatus } from '../types';
import { getUser, createUser, updateUser, deleteUser, getUserProjectAssignments, getAllProjectAssignments, updateUserProjects } from '../api-client';

const AVATAR_COLORS = [
  '#818CF8', // Purple
  '#F472B6', // Pink
  '#34D399', // Green
  '#FBBF24', // Yellow
  '#60A5FA', // Blue
  '#F87171', // Red
];

const STATUS_OPTIONS: { value: UserStatus; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'pending', label: 'Pending' },
];

const STATUS_CLASSES: Record<string, string> = {
  on_track: 'status-on-track',
  at_risk: 'status-at-risk',
  planning: 'status-planning',
  overdue: 'status-overdue',
};

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

function ConfirmModal({ isOpen, title, message, onConfirm, onCancel }: ConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3 className="modal-title">{title}</h3>
        <p className="modal-text">{message}</p>
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={onCancel}>Cancel</button>
          <button className="btn btn-danger" onClick={onConfirm}>Remove</button>
        </div>
      </div>
    </div>
  );
}

export default function AddEditUser() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('member');
  const [status, setStatus] = useState<UserStatus>('active');
  const [avatarColor, setAvatarColor] = useState(AVATAR_COLORS[0]);
  const [projects, setProjects] = useState<ProjectAssignment[]>([]);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<{ fullName?: string; email?: string }>({});
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);
  const [user, setUser] = useState<UserWithProjects | null>(null);

  useEffect(() => {
    if (isEdit && id) {
      loadUser(id);
    } else {
      loadAllProjects();
    }
  }, [id, isEdit]);

  async function loadUser(userId: string) {
    try {
      const [userData, projectsData] = await Promise.all([
        getUser(userId),
        getUserProjectAssignments(userId),
      ]);
      setUser(userData);
      setFullName(userData.full_name);
      setEmail(userData.email);
      setRole(userData.role);
      setStatus(userData.status);
      setAvatarColor(userData.avatar_color || AVATAR_COLORS[0]);
      setProjects(projectsData);
    } catch (error) {
      console.error('Failed to load user:', error);
      navigate('/users');
    } finally {
      setLoading(false);
    }
  }

  async function loadAllProjects() {
    try {
      const data = await getAllProjectAssignments();
      setProjects(data);
    } catch (error) {
      console.error('Failed to load projects:', error);
    } finally {
      setLoading(false);
    }
  }

  function validate(): boolean {
    const newErrors: { fullName?: string; email?: string } = {};
    if (!fullName.trim()) {
      newErrors.fullName = 'Full name is required';
    }
    if (!email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = 'Invalid email format';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      const data: UserCreate | UserUpdate = {
        full_name: fullName.trim(),
        email: email.trim(),
        role,
        status,
        avatar_color: avatarColor,
      };

      let userId = id;
      if (isEdit && id) {
        await updateUser(id, data);
      } else {
        const newUser = await createUser(data as UserCreate);
        userId = newUser.id;
      }

      // Update project assignments
      if (userId) {
        const assignedProjectIds = projects.filter(p => p.assigned).map(p => p.id);
        await updateUserProjects(userId, assignedProjectIds);
      }

      navigate('/users');
    } catch (error) {
      console.error('Failed to save user:', error);
      if (error instanceof Error && error.message.includes('Email already exists')) {
        setErrors({ email: 'Email already exists in this workspace' });
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!id) return;
    try {
      await deleteUser(id);
      navigate('/users');
    } catch (error) {
      console.error('Failed to delete user:', error);
    }
  }

  function toggleProject(projectId: string) {
    setProjects(projects.map(p =>
      p.id === projectId ? { ...p, assigned: !p.assigned } : p
    ));
  }

  if (loading) {
    return <div className="loading">Loading user...</div>;
  }

  const assignedProjects = projects.filter(p => p.assigned);
  const totalTasksAssigned = assignedProjects.reduce((sum, p) => sum + p.tasks_total, 0);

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
        <div className="form-header-tabs">
          <button className={`form-tab ${!isEdit ? 'active' : ''}`} onClick={() => navigate('/users/new')}>Add</button>
          <button className={`form-tab ${isEdit ? 'active' : ''}`} disabled={!isEdit}>Edit</button>
        </div>
      </div>

      <div className="form-container">
        <form className="form-card" style={{ width: '560px' }} onSubmit={handleSubmit}>
          <div className="form-card-header">
            <h2 className="form-card-title">User details</h2>
          </div>

          <div className="form-card-body">
            <div className="form-group">
              <label className="form-label">Full name *</label>
              <input
                type="text"
                className={`form-input ${errors.fullName ? 'error' : ''}`}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter full name"
              />
              {errors.fullName && <p className="form-error">{errors.fullName}</p>}
            </div>

            <div className="form-group">
              <label className="form-label">Email *</label>
              <input
                type="email"
                className={`form-input ${errors.email ? 'error' : ''}`}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter email"
              />
              {errors.email && <p className="form-error">{errors.email}</p>}
            </div>

            <div className="form-group">
              <label className="form-label">Role</label>
              <div className="radio-group">
                <div
                  className={`radio-option ${role === 'admin' ? 'selected' : ''}`}
                  onClick={() => setRole('admin')}
                >
                  Admin
                </div>
                <div
                  className={`radio-option ${role === 'member' ? 'selected' : ''}`}
                  onClick={() => setRole('member')}
                >
                  Member
                </div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Status</label>
              <div className="form-select" onClick={() => setShowStatusDropdown(!showStatusDropdown)}>
                <div className="form-select-trigger">
                  <div className="form-select-value">
                    <span className={`status-badge status-${status}`}>
                      {STATUS_OPTIONS.find(s => s.value === status)?.label}
                    </span>
                  </div>
                  <span className="form-select-icon">▾</span>
                </div>
                {showStatusDropdown && (
                  <div className="form-select-dropdown">
                    {STATUS_OPTIONS.map((option) => (
                      <div
                        key={option.value}
                        className="form-select-option"
                        onClick={(e) => {
                          e.stopPropagation();
                          setStatus(option.value);
                          setShowStatusDropdown(false);
                        }}
                      >
                        <span className={`status-badge status-${option.value}`}>
                          {option.label}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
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
              <div className="danger-zone">
                <div className="danger-zone-content">
                  <span className="danger-zone-title">Remove user</span>
                  <span className="danger-zone-text">
                    This will revoke access and unassign all projects.
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => setDeleteModal(true)}
                >
                  Remove
                </button>
              </div>
            )}
          </div>

          <div className="form-card-footer">
            <button
              type="button"
              className="btn btn-secondary btn-lg"
              onClick={() => navigate('/users')}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save user'}
            </button>
          </div>
        </form>

        <div className="form-card" style={{ width: '776px' }}>
          <div className="form-card-header">
            <h2 className="form-card-title">Assign projects</h2>
            <span className="form-card-subtitle">
              {assignedProjects.length} of {projects.length} assigned
            </span>
          </div>

          <div className="form-card-body">
            <div className="assignment-list">
              {projects.map((project) => (
                <div
                  key={project.id}
                  className={`assignment-item ${project.assigned ? 'assigned' : ''}`}
                  onClick={() => toggleProject(project.id)}
                >
                  <div className="assignment-info">
                    <div className="assignment-name">
                      <div
                        className="assignment-dot"
                        style={{ backgroundColor: getStatusColor(project.status) }}
                      />
                      <span className={`assignment-name-text ${!project.assigned ? 'muted' : ''}`}>
                        {project.name}
                      </span>
                    </div>
                  </div>
                  <div className="assignment-meta">
                    <span className={`assignment-status status-badge ${project.assigned ? STATUS_CLASSES[project.status] : ''}`}
                      style={!project.assigned ? { background: '#F3F4F6', color: '#9CA3AF' } : {}}>
                      {getStatusLabel(project.status)}
                    </span>
                    <span className={`assignment-date ${!project.assigned ? 'muted' : ''}`}>
                      {formatDate(project.due_date)}
                    </span>
                    <span className={`assignment-tasks ${!project.assigned ? 'muted' : ''}`}>
                      {project.tasks_completed}/{project.tasks_total} tasks
                    </span>
                    <div className={`assignment-toggle ${project.assigned ? 'on' : 'off'}`}>
                      <div className="toggle-knob" />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="assignment-summary">
              <div className="assignment-summary-left">
                <span className="assignment-summary-label">Assigned to</span>
                <span className="assignment-summary-value">
                  {assignedProjects.length > 0
                    ? assignedProjects.map(p => p.name).join(', ')
                    : 'No projects assigned'}
                </span>
              </div>
              <div className="assignment-summary-right">
                <span className="assignment-summary-tasks">Total tasks assigned</span>
                <span className="assignment-summary-count">{totalTasksAssigned}</span>
              </div>
            </div>
          </div>

          <div className="form-card-footer">
            <button
              type="button"
              className="btn btn-secondary btn-lg"
              onClick={() => navigate('/users')}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              disabled={saving}
              onClick={handleSubmit}
            >
              Save
            </button>
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={deleteModal}
        title="Remove user?"
        message={`Are you sure you want to remove "${user?.full_name}"? This will revoke their access and unassign all projects.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteModal(false)}
      />
    </div>
  );
}

function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    on_track: '#34D399',
    at_risk: '#F472B6',
    planning: '#FBBF24',
    overdue: '#EF4444',
  };
  return colors[status] || '#6366F1';
}

function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    on_track: 'On track',
    at_risk: 'At risk',
    planning: 'Planning',
    overdue: 'Overdue',
  };
  return labels[status] || status;
}
