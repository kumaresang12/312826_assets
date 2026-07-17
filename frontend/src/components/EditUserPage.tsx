import { useState, useEffect, useCallback } from 'react';
import { Link, NavLink, useParams, useNavigate } from 'react-router-dom';
import type {
  UserRole,
  UserStatus,
  ProjectListItem,
  InviteUserRequest,
  UpdateUserRequest,
} from '../types';
import {
  get_user,
  invite_user,
  update_user,
  remove_user,
  list_projects,
} from '../api-client';

interface UserFormData {
  full_name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  avatar_color: string;
  project_ids: string[];
}

const AVATAR_COLORS = [
  '#818CF8',
  '#F472B6',
  '#34D399',
  '#FBBF24',
  '#60A5FA',
  '#F87171',
];

function EditUserPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [projects, setProjects] = useState<ProjectListItem[]>([]);

  const [formData, setFormData] = useState<UserFormData>({
    full_name: '',
    email: '',
    role: 'member',
    status: 'active',
    avatar_color: AVATAR_COLORS[0],
    project_ids: [],
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Always fetch projects for assignment
      const projectsResponse = await list_projects({ page_size: 100 });
      setProjects(projectsResponse.items);

      if (isEditMode && id) {
        const userData = await get_user(id);
        setFormData({
          full_name: userData.full_name || '',
          email: userData.email,
          role: userData.role,
          status: userData.status,
          avatar_color: userData.avatar_color || AVATAR_COLORS[0],
          project_ids: userData.assigned_projects.map((p) => p.id),
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [id, isEditMode]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleRoleChange = (role: UserRole) => {
    setFormData((prev) => ({ ...prev, role }));
  };

  const handleColorChange = (color: string) => {
    setFormData((prev) => ({ ...prev, avatar_color: color }));
  };

  const handleProjectToggle = (projectId: string) => {
    setFormData((prev) => {
      const isAssigned = prev.project_ids.includes(projectId);
      return {
        ...prev,
        project_ids: isAssigned
          ? prev.project_ids.filter((id) => id !== projectId)
          : [...prev.project_ids, projectId],
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.email.trim()) {
      setError('Email is required');
      return;
    }

    try {
      setSaving(true);
      setError(null);

      if (isEditMode && id) {
        const updateData: UpdateUserRequest = {
          full_name: formData.full_name || null,
          email: formData.email,
          role: formData.role,
          status: formData.status,
          avatar_color: formData.avatar_color,
          project_ids: formData.project_ids,
        };
        await update_user(id, updateData);
      } else {
        const inviteData: InviteUserRequest = {
          email: formData.email,
          full_name: formData.full_name || null,
          role: formData.role,
          avatar_color: formData.avatar_color,
          project_ids: formData.project_ids,
        };
        await invite_user(inviteData);
      }

      navigate('/users');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save user');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    if (
      !window.confirm(
        'This will revoke access and unassign all projects. Are you sure?'
      )
    ) {
      return;
    }

    try {
      if (id) {
        await remove_user(id);
        navigate('/users');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove user');
    }
  };

  const getStatusBadgeClass = (status: ProjectListItem['status']): string => {
    switch (status) {
      case 'on_track':
        return 'status-on_track';
      case 'at_risk':
        return 'status-at_risk';
      case 'planning':
        return 'status-planning';
      case 'completed':
        return 'status-completed';
      default:
        return '';
    }
  };

  const getStatusLabel = (status: ProjectListItem['status']): string => {
    switch (status) {
      case 'on_track':
        return 'On track';
      case 'at_risk':
        return 'At risk';
      case 'planning':
        return 'Planning';
      case 'completed':
        return 'Completed';
      default:
        return status;
    }
  };

  const formatDate = (dateString: string | null): string => {
    if (!dateString) return '—';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const assignedCount = formData.project_ids.length;
  const totalProjects = projects.length;

  const assignedProjectNames = projects
    .filter((p) => formData.project_ids.includes(p.id))
    .map((p) => p.name)
    .join(', ');

  const totalTasksAssigned = projects
    .filter((p) => formData.project_ids.includes(p.id))
    .reduce((sum, p) => sum + p.task_summary.total, 0);

  // Color palette for project icons
  const getProjectIconColor = (index: number): string => {
    const colors = ['#6366F1', '#F472B6', '#34D399', '#FBBF24', '#60A5FA'];
    return colors[index % colors.length];
  };

  if (loading) {
    return (
      <div className="app">
        <header className="header">
          <nav className="header-nav">
            <NavLink
              to="/projects"
              className={({ isActive }) =>
                `nav-link ${isActive ? 'nav-link-active' : ''}`
              }
            >
              Projects
            </NavLink>
            <NavLink
              to="/users"
              className={({ isActive }) =>
                `nav-link ${isActive ? 'nav-link-active' : ''}`
              }
            >
              Users
            </NavLink>
          </nav>
        </header>
        <main className="main-content">
          <div className="loading">Loading...</div>
        </main>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="header">
        <div className="breadcrumb">
          <Link to="/users" className="breadcrumb-link">
            Users
          </Link>
          <span className="breadcrumb-separator"> / </span>
          <span className="breadcrumb-current">
            {isEditMode ? 'Edit user' : 'Add user'}
          </span>
        </div>
        <div className="form-tabs">
          <span className={`form-tab ${!isEditMode ? 'active' : ''}`}>Add</span>
          <span className={`form-tab ${isEditMode ? 'active' : ''}`}>Edit</span>
        </div>
      </header>

      <main className="main-content">
        {error && <div className="form-error">{error}</div>}

        <form onSubmit={handleSubmit} className="user-form-layout">
          {/* Left Panel - User Details */}
          <div className="user-form-panel user-details-panel">
            <div className="form-header">
              <h2 className="form-title">User details</h2>
            </div>

            <div className="form-group">
              <label className="form-label">Full name *</label>
              <input
                type="text"
                name="full_name"
                value={formData.full_name}
                onChange={handleInputChange}
                className="form-input"
                placeholder="Enter full name"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Email *</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                className="form-input"
                placeholder="Enter email address"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Role</label>
              <div className="role-toggle">
                <button
                  type="button"
                  className={`role-toggle-btn ${formData.role === 'admin' ? 'active' : ''}`}
                  onClick={() => handleRoleChange('admin')}
                >
                  Admin
                </button>
                <button
                  type="button"
                  className={`role-toggle-btn ${formData.role === 'member' ? 'active' : ''}`}
                  onClick={() => handleRoleChange('member')}
                >
                  Member
                </button>
              </div>
            </div>

            {isEditMode && (
              <div className="form-group">
                <label className="form-label">Status</label>
                <div className="form-select-wrapper">
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleInputChange}
                    className="form-select"
                  >
                    <option value="active">Active</option>
                    <option value="pending">Pending</option>
                    <option value="inactive">Inactive</option>
                  </select>
                  <div className="form-select-status">
                    <span
                      className={`status-badge-small user-status-${formData.status}`}
                    >
                      {formData.status.charAt(0).toUpperCase() +
                        formData.status.slice(1)}
                    </span>
                  </div>
                  <span className="form-select-arrow">⌄</span>
                </div>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Avatar color</label>
              <div className="avatar-color-picker">
                {AVATAR_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`avatar-color-btn ${formData.avatar_color === color ? 'selected' : ''}`}
                    style={{ backgroundColor: color }}
                    onClick={() => handleColorChange(color)}
                    aria-label={`Select color ${color}`}
                  />
                ))}
              </div>
            </div>

            {isEditMode && (
              <div className="danger-zone">
                <div className="danger-zone-content">
                  <div>
                    <div className="danger-zone-title">Remove user</div>
                    <div className="danger-zone-text">
                      This will revoke access and unassign all projects.
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-danger"
                    onClick={handleRemove}
                  >
                    Remove
                  </button>
                </div>
              </div>
            )}

            <div className="form-actions">
              <Link to="/users" className="btn-secondary">
                Cancel
              </Link>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save user'}
              </button>
            </div>
          </div>

          {/* Right Panel - Assign Projects */}
          <div className="user-form-panel assign-projects-panel">
            <div className="form-header">
              <h2 className="form-title">Assign projects</h2>
              <span className="assign-count">
                {assignedCount} of {totalProjects} assigned
              </span>
            </div>

            <div className="project-assignment-list">
              {projects.map((project, index) => {
                const isAssigned = formData.project_ids.includes(project.id);
                return (
                  <div
                    key={project.id}
                    className={`project-assignment-item ${isAssigned ? 'assigned' : ''}`}
                    onClick={() => handleProjectToggle(project.id)}
                  >
                    <div className="project-assignment-icon">
                      <div
                        className="project-icon-square"
                        style={{ backgroundColor: getProjectIconColor(index) }}
                      />
                    </div>
                    <div className="project-assignment-info">
                      <span
                        className={`project-assignment-name ${!isAssigned ? 'muted' : ''}`}
                      >
                        {project.name}
                      </span>
                    </div>
                    <div className="project-assignment-status">
                      <span
                        className={`status-badge-small ${isAssigned ? getStatusBadgeClass(project.status) : 'status-muted'}`}
                      >
                        {getStatusLabel(project.status)}
                      </span>
                    </div>
                    <div className="project-assignment-date">
                      <span className={!isAssigned ? 'text-muted' : ''}>
                        {formatDate(project.due_date)}
                      </span>
                    </div>
                    <div className="project-assignment-tasks">
                      <span className={!isAssigned ? 'text-muted' : ''}>
                        {project.task_summary.completed}/{project.task_summary.total} tasks
                      </span>
                    </div>
                    <div className="project-assignment-toggle">
                      <div
                        className={`toggle-switch ${isAssigned ? 'on' : 'off'}`}
                      >
                        <div className="toggle-knob" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="assignment-summary">
              <div className="assignment-summary-row">
                <span className="assignment-summary-label">Assigned to</span>
                <span className="assignment-summary-value">
                  {assignedProjectNames || 'No projects assigned'}
                </span>
              </div>
              <div className="assignment-summary-row">
                <span className="assignment-summary-label">
                  Total tasks assigned
                </span>
                <span className="assignment-summary-count">
                  {totalTasksAssigned}
                </span>
              </div>
            </div>

            <div className="form-actions">
              <Link to="/users" className="btn-secondary">
                Cancel
              </Link>
              <button type="submit" className="btn-primary-short" disabled={saving}>
                Save
              </button>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}

export default EditUserPage;
