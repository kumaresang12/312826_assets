import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { listProjects, deleteUser, getUser, createUser, updateUser, updateUserProjects } from '../api-client';
import type { UserRole, UserStatus, UserCreateRequest, UserUpdateRequest, ProjectWithAssignment, ProjectStatus } from '../types';

const AVATAR_COLOR_OPTIONS = ['#818CF8', '#F472B6', '#34D399', '#FBBF24', '#60A5FA', '#F87171'];

function getStatusClass(status: ProjectStatus): string {
  switch (status) {
    case 'on_track': return 'on-track';
    case 'at_risk': return 'at-risk';
    case 'planning': return 'planning';
    case 'completed': return 'completed';
    default: return '';
  }
}

function getStatusLabel(status: ProjectStatus): string {
  switch (status) {
    case 'on_track': return 'On track';
    case 'at_risk': return 'At risk';
    case 'planning': return 'Planning';
    case 'completed': return 'Completed';
    default: return status;
  }
}

function getUserStatusClass(status: UserStatus): string {
  switch (status) {
    case 'active': return 'user-status-active';
    case 'inactive': return 'user-status-inactive';
    case 'pending': return 'user-status-pending';
    default: return '';
  }
}

function getUserStatusLabel(status: UserStatus): string {
  switch (status) {
    case 'active': return 'Active';
    case 'inactive': return 'Inactive';
    case 'pending': return 'Pending';
    default: return status;
  }
}

function getProjectStatusColor(status: ProjectStatus): string {
  switch (status) {
    case 'on_track': return '#6366F1';
    case 'at_risk': return '#F472B6';
    case 'planning': return '#FBBF24';
    case 'completed': return '#34D399';
    default: return '#6366F1';
  }
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

interface UserFormState {
  full_name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  avatar_color: string;
}

export default function UserFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [form, setForm] = useState<UserFormState>({
    full_name: '',
    email: '',
    role: 'member',
    status: 'active',
    avatar_color: AVATAR_COLOR_OPTIONS[0],
  });
  const [allProjects, setAllProjects] = useState<ProjectWithAssignment[]>([]);
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [id]);

  async function loadData() {
    try {
      setLoading(true);
      setError(null);

      if (id) {
        const user = await getUser(id);
        setForm({
          full_name: user.full_name,
          email: user.email,
          role: user.role,
          status: user.status,
          avatar_color: user.avatar_color || AVATAR_COLOR_OPTIONS[0],
        });
        setAllProjects(user.all_projects);
        setSelectedProjectIds(user.all_projects.filter((p) => p.is_assigned).map((p) => p.id));
      } else {
        const projectsResponse = await listProjects({ page_size: 100 });
        const projectsWithAssignment: ProjectWithAssignment[] = projectsResponse.items.map((p) => ({
          id: p.id,
          name: p.name,
          status: p.status,
          due_date: p.due_date,
          task_count: p.task_count,
          completed_tasks: p.completed_tasks,
          is_assigned: false,
        }));
        setAllProjects(projectsWithAssignment);
      }
    } catch (err) {
      setError('Failed to load data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.full_name.trim()) {
      alert('Full name is required');
      return;
    }
    if (!form.email.trim()) {
      alert('Email is required');
      return;
    }

    try {
      setSaving(true);

      if (isEdit && id) {
        const updateData: UserUpdateRequest = {
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          role: form.role,
          status: form.status,
          avatar_color: form.avatar_color,
        };
        await updateUser(id, updateData);
        await updateUserProjects(id, { project_ids: selectedProjectIds });
      } else {
        const createData: UserCreateRequest = {
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          role: form.role,
          avatar_color: form.avatar_color,
        };
        await createUser(createData);
      }
      navigate('/users');
    } catch (err) {
      console.error('Failed to save user:', err);
      alert('Failed to save user');
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove() {
    if (!id) return;
    if (!window.confirm('This will revoke access and unassign all projects. Are you sure?')) {
      return;
    }
    try {
      await deleteUser(id);
      navigate('/users');
    } catch (err) {
      console.error('Failed to remove user:', err);
      alert('Failed to remove user');
    }
  }

  function handleProjectToggle(projectId: string) {
    if (selectedProjectIds.includes(projectId)) {
      setSelectedProjectIds(selectedProjectIds.filter((pid) => pid !== projectId));
    } else {
      setSelectedProjectIds([...selectedProjectIds, projectId]);
    }
  }

  function getTotalTasksAssigned(): number {
    return allProjects
      .filter((p) => selectedProjectIds.includes(p.id))
      .reduce((sum, p) => sum + p.task_count, 0);
  }

  function getAssignedProjectNames(): string {
    const names = allProjects
      .filter((p) => selectedProjectIds.includes(p.id))
      .map((p) => p.name);
    return names.length > 0 ? names.join(', ') : 'None';
  }

  if (loading) {
    return (
      <div className="app">
        <header className="header">
          <div className="breadcrumb">
            <Link to="/users" className="breadcrumb-link">Users</Link>
            <span className="breadcrumb-separator"> / </span>
            <span className="breadcrumb-current">Add / Edit user</span>
          </div>
          <div className="header-tabs">
            <span className={`header-tab ${!isEdit ? 'active' : ''}`}>Add</span>
            <span className={`header-tab ${isEdit ? 'active' : ''}`}>Edit</span>
          </div>
        </header>
        <div className="loading">Loading...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app">
        <header className="header">
          <div className="breadcrumb">
            <Link to="/users" className="breadcrumb-link">Users</Link>
            <span className="breadcrumb-separator"> / </span>
            <span className="breadcrumb-current">Add / Edit user</span>
          </div>
        </header>
        <div className="empty-state">
          <p>{error}</p>
          <button className="btn btn-primary" onClick={loadData}>Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="header">
        <div className="breadcrumb">
          <Link to="/users" className="breadcrumb-link">Users</Link>
          <span className="breadcrumb-separator"> / </span>
          <span className="breadcrumb-current">Add / Edit user</span>
        </div>
        <div className="header-tabs">
          <span className={`header-tab ${!isEdit ? 'active' : ''}`}>Add</span>
          <span className={`header-tab ${isEdit ? 'active' : ''}`}>Edit</span>
        </div>
      </header>

      <div className="user-form-layout">
        <form className="user-form-card" onSubmit={handleSubmit}>
          <div className="user-form-section-header">
            <h2 className="user-form-section-title">User details</h2>
          </div>

          <div className="user-form-body">
            <div className="form-group">
              <label className="form-label">Full name *</label>
              <input
                type="text"
                className="form-input focused"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                placeholder="Enter full name"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Email *</label>
              <input
                type="email"
                className="form-input"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="Enter email address"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Role</label>
              <div className="role-buttons">
                <button
                  type="button"
                  className={`role-button ${form.role === 'admin' ? 'active' : ''}`}
                  onClick={() => setForm({ ...form, role: 'admin' })}
                >
                  Admin
                </button>
                <button
                  type="button"
                  className={`role-button ${form.role === 'member' ? 'active' : ''}`}
                  onClick={() => setForm({ ...form, role: 'member' })}
                >
                  Member
                </button>
              </div>
            </div>

            {isEdit && (
              <div className="form-group">
                <label className="form-label">Status</label>
                <div className="status-select-wrapper">
                  <div className="status-select-display">
                    <span className={`status-badge-inline ${getUserStatusClass(form.status)}`}>
                      {getUserStatusLabel(form.status)}
                    </span>
                    <span className="select-arrow">⌄</span>
                  </div>
                  <select
                    className="status-select-hidden"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as UserStatus })}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="pending">Pending</option>
                  </select>
                </div>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Avatar color</label>
              <div className="color-picker">
                {AVATAR_COLOR_OPTIONS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`color-swatch ${form.avatar_color === color ? 'selected' : ''}`}
                    style={{ backgroundColor: color }}
                    onClick={() => setForm({ ...form, avatar_color: color })}
                  />
                ))}
              </div>
            </div>

            {isEdit && (
              <div className="user-danger-zone">
                <div className="user-danger-zone-content">
                  <div>
                    <span className="user-danger-zone-title">Remove user</span>
                    <p className="user-danger-zone-text">
                      This will revoke access and unassign all projects.
                    </p>
                  </div>
                  <button type="button" className="btn-remove" onClick={handleRemove}>
                    Remove
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="user-form-footer">
            <button type="button" className="btn-cancel" onClick={() => navigate('/users')}>
              Cancel
            </button>
            <button type="submit" className="btn-save-user" disabled={saving}>
              {saving ? 'Saving...' : 'Save user'}
            </button>
          </div>
        </form>

        <div className="projects-panel">
          <div className="projects-panel-header">
            <h2 className="projects-panel-title">Assign projects</h2>
            <span className="assigned-count">{selectedProjectIds.length} of {allProjects.length} assigned</span>
          </div>

          <div className="projects-list">
            {allProjects.map((project) => {
              const isAssigned = selectedProjectIds.includes(project.id);
              return (
                <div
                  key={project.id}
                  className={`project-assignment-row ${isAssigned ? 'assigned' : ''}`}
                  onClick={() => handleProjectToggle(project.id)}
                >
                  <div
                    className="project-color-dot"
                    style={{ backgroundColor: getProjectStatusColor(project.status) }}
                  />
                  <span className={`project-assignment-name ${isAssigned ? '' : 'muted'}`}>
                    {project.name}
                  </span>
                  <span className={`project-status-pill ${getStatusClass(project.status)} ${isAssigned ? '' : 'muted-badge'}`}>
                    {getStatusLabel(project.status)}
                  </span>
                  <span className={`project-assignment-date ${isAssigned ? '' : 'muted'}`}>
                    {formatDate(project.due_date)}
                  </span>
                  <span className={`project-assignment-tasks ${isAssigned ? '' : 'muted'}`}>
                    {project.completed_tasks}/{project.task_count} tasks
                  </span>
                  <div className={`toggle-switch ${isAssigned ? 'on' : 'off'}`}>
                    <div className="toggle-knob" />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="assignment-summary">
            <div className="assignment-summary-row">
              <span className="assignment-summary-label">Assigned to</span>
              <span className="assignment-summary-value">{getAssignedProjectNames()}</span>
            </div>
            <div className="assignment-summary-row">
              <span className="assignment-summary-label">Total tasks assigned</span>
              <span className="assignment-summary-count">{getTotalTasksAssigned()}</span>
            </div>
          </div>

          <div className="projects-panel-footer">
            <button type="button" className="btn-cancel" onClick={() => navigate('/users')}>
              Cancel
            </button>
            <button type="button" className="btn-save-projects" onClick={handleSubmit} disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
