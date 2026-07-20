import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import type { UserResponse, UserUpdateInput, ProjectListItem } from '../types';
import { getUser, updateUser, deleteUser, listProjects, updateUserProjects } from '../api-client';

const AVATAR_COLORS = [
  '#818CF8',
  '#F472B6',
  '#34D399',
  '#FBBF24',
  '#60A5FA',
  '#F87171',
];

interface UserFormData {
  full_name: string;
  email: string;
  role: 'admin' | 'member';
  status: 'active' | 'pending' | 'inactive';
  avatar_color: string;
}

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
    case 'completed': return 'Completed';
    default: return status;
  }
}

export function UserEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);

  const [_user, setUser] = useState<UserResponse | null>(null);
  const [formData, setFormData] = useState<UserFormData>({
    full_name: '',
    email: '',
    role: 'member',
    status: 'active',
    avatar_color: '#818CF8',
  });
  const [allProjects, setAllProjects] = useState<ProjectListItem[]>([]);
  const [assignedProjectIds, setAssignedProjectIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        setError(null);

        // Load all projects
        const projectsRes = await listProjects({ page_size: 100 });
        setAllProjects(projectsRes.items);

        if (isEditMode && id) {
          // Load user data
          const userData = await getUser(id);
          setUser(userData);
          setFormData({
            full_name: userData.full_name,
            email: userData.email,
            role: userData.role,
            status: userData.status,
            avatar_color: userData.avatar_color,
          });
          // Set assigned projects
          const assignedIds = new Set(userData.assigned_projects.map(p => p.id));
          setAssignedProjectIds(assignedIds);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [id, isEditMode]);

  const handleInputChange = (field: keyof UserFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const toggleProjectAssignment = (projectId: string) => {
    setAssignedProjectIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(projectId)) {
        newSet.delete(projectId);
      } else {
        newSet.add(projectId);
      }
      return newSet;
    });
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);

      if (isEditMode && id) {
        // Update user details
        const updateData: UserUpdateInput = {
          full_name: formData.full_name,
          email: formData.email,
          role: formData.role,
          status: formData.status,
          avatar_color: formData.avatar_color,
        };
        await updateUser(id, updateData);

        // Update project assignments
        await updateUserProjects(id, Array.from(assignedProjectIds));
      }

      navigate('/users');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save user');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    if (!id) return;
    if (!window.confirm('Are you sure you want to remove this user? This will revoke access and unassign all projects.')) {
      return;
    }

    try {
      setSaving(true);
      await deleteUser(id);
      navigate('/users');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove user');
      setSaving(false);
    }
  };

  const handleCancel = () => {
    navigate('/users');
  };

  // Calculate totals
  const assignedProjects = allProjects.filter(p => assignedProjectIds.has(p.id));
  const totalTasksAssigned = assignedProjects.reduce((sum, p) => sum + p.tasks_total, 0);
  const assignedProjectNames = assignedProjects.map(p => p.name).join(', ');

  if (loading) {
    return (
      <div className="page-content">
        <div className="edit-page-header">
          <div className="breadcrumb">
            <Link to="/users" className="breadcrumb-link">Users</Link>
            <span className="breadcrumb-separator"> / </span>
            <span className="breadcrumb-current">Loading...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-content">
      <div className="user-edit-header">
        <div className="breadcrumb">
          <Link to="/users" className="breadcrumb-link">Users</Link>
          <span className="breadcrumb-separator"> / </span>
          <span className="breadcrumb-current">{isEditMode ? 'Edit user' : 'Add user'}</span>
        </div>
        <div className="user-edit-tabs">
          <div className={`user-edit-tab ${!isEditMode ? 'active' : ''}`}>Add</div>
          <div className={`user-edit-tab ${isEditMode ? 'active' : ''}`}>Edit</div>
        </div>
      </div>

      {error && <div className="error-message" style={{ margin: '16px 40px' }}>{error}</div>}

      <div className="user-edit-content">
        {/* Left Panel - User Details */}
        <div className="user-details-panel">
          <div className="panel-header">
            <h2 className="panel-title">User details</h2>
          </div>

          <div className="panel-body">
            <div className="form-group">
              <label className="form-label">Full name *</label>
              <input
                type="text"
                className="form-input"
                value={formData.full_name}
                onChange={(e) => handleInputChange('full_name', e.target.value)}
                placeholder="Enter full name"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Email *</label>
              <input
                type="email"
                className="form-input"
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                placeholder="Enter email address"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Role</label>
              <div className="role-toggle">
                <button
                  type="button"
                  className={`role-toggle-btn ${formData.role === 'admin' ? 'active' : ''}`}
                  onClick={() => handleInputChange('role', 'admin')}
                >
                  Admin
                </button>
                <button
                  type="button"
                  className={`role-toggle-btn ${formData.role === 'member' ? 'active' : ''}`}
                  onClick={() => handleInputChange('role', 'member')}
                >
                  Member
                </button>
              </div>
            </div>

            {isEditMode && (
              <div className="form-group">
                <label className="form-label">Status</label>
                <div className="form-select-wrapper">
                  <div className="form-select-status">
                    <span className={`user-status-badge ${formData.status}`}>
                      {formData.status === 'active' ? 'Active' : formData.status === 'pending' ? 'Pending' : 'Inactive'}
                    </span>
                  </div>
                  <select
                    className="form-select"
                    value={formData.status}
                    onChange={(e) => handleInputChange('status', e.target.value)}
                  >
                    <option value="active">Active</option>
                    <option value="pending">Pending</option>
                    <option value="inactive">Inactive</option>
                  </select>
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
                    className={`avatar-color-option ${formData.avatar_color === color ? 'selected' : ''}`}
                    style={{ backgroundColor: color }}
                    onClick={() => handleInputChange('avatar_color', color)}
                  />
                ))}
              </div>
            </div>

            {isEditMode && (
              <div className="danger-zone user-danger-zone">
                <div className="danger-zone-content">
                  <div>
                    <div className="danger-zone-title">Remove user</div>
                    <div className="danger-zone-text">This will revoke access and unassign all projects.</div>
                  </div>
                  <button className="btn btn-danger-small" onClick={handleRemove} disabled={saving}>
                    Remove
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="panel-footer">
            <button className="btn btn-secondary" onClick={handleCancel} disabled={saving}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : 'Save user'}
            </button>
          </div>
        </div>

        {/* Right Panel - Assign Projects */}
        <div className="assign-projects-panel">
          <div className="panel-header">
            <h2 className="panel-title">Assign projects</h2>
            <span className="assign-count">{assignedProjectIds.size} of {allProjects.length} assigned</span>
          </div>

          <div className="panel-body projects-list-body">
            {allProjects.map((project) => {
              const isAssigned = assignedProjectIds.has(project.id);
              return (
                <div
                  key={project.id}
                  className={`project-assign-row ${isAssigned ? 'assigned' : ''}`}
                  onClick={() => toggleProjectAssignment(project.id)}
                >
                  <div className="project-assign-info">
                    <div
                      className="project-assign-dot"
                      style={{ backgroundColor: isAssigned ? '#6366F1' : getProjectColor(project.status) }}
                    />
                    <span className={`project-assign-name ${isAssigned ? '' : 'muted'}`}>
                      {project.name}
                    </span>
                  </div>
                  <div className={`project-assign-status status-badge-small ${project.status} ${!isAssigned ? 'muted-badge' : ''}`}>
                    {getStatusLabel(project.status)}
                  </div>
                  <div className={`project-assign-date ${!isAssigned ? 'muted' : ''}`}>
                    {formatDate(project.due_date)}
                  </div>
                  <div className={`project-assign-tasks ${!isAssigned ? 'muted' : ''}`}>
                    {project.tasks_completed}/{project.tasks_total} tasks
                  </div>
                  <div className="project-assign-toggle">
                    <div className={`toggle-switch ${isAssigned ? 'on' : 'off'}`}>
                      <div className="toggle-knob" />
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Summary Row */}
            <div className="assign-summary-row">
              <div className="assign-summary-left">
                <div className="assign-summary-label">Assigned to</div>
                <div className="assign-summary-value">
                  {assignedProjectNames || 'No projects assigned'}
                </div>
              </div>
              <div className="assign-summary-right">
                <div className="assign-summary-label">Total tasks assigned</div>
                <div className="assign-summary-total">{totalTasksAssigned}</div>
              </div>
            </div>
          </div>

          <div className="panel-footer">
            <button className="btn btn-secondary" onClick={handleCancel} disabled={saving}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function getProjectColor(status: string): string {
  switch (status) {
    case 'on_track': return '#34D399';
    case 'at_risk': return '#F472B6';
    case 'overdue': return '#F87171';
    case 'planning': return '#FBBF24';
    case 'completed': return '#60A5FA';
    default: return '#9CA3AF';
  }
}