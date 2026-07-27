/**
 * User Add/Edit Form with Project Assignment
 */
import { useEffect, useState, useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  getUser,
  createUser,
  updateUser,
  deleteUser,
  getProjects,
} from '../api-client';
import type {
  UserWithProjects,
  UserCreate,
  UserUpdate,
  UserRole,
  UserStatus,
  ProjectWithDetails,
  ProjectStatus,
} from '../types';

const AVATAR_COLORS = [
  '#818CF8', // Purple
  '#F472B6', // Pink
  '#34D399', // Teal
  '#FBBF24', // Amber
  '#60A5FA', // Blue
  '#F87171', // Red
];

const ROLE_OPTIONS: UserRole[] = ['Admin', 'Member'];
const STATUS_OPTIONS: UserStatus[] = ['Active', 'Inactive', 'Pending'];

// Get status class for badge
function getStatusClass(status: ProjectStatus): string {
  switch (status) {
    case 'On track': return 'on-track';
    case 'At risk': return 'at-risk';
    case 'Planning': return 'planning';
    case 'Overdue': return 'overdue';
    default: return '';
  }
}

// Get project icon color
function getProjectColor(name: string, status: ProjectStatus): string {
  const colors: Record<string, string> = {
    'Website Redesign Q3': '#6366F1',
    'Mobile App v2': '#F472B6',
    'Q3 Marketing Campaign': '#34D399',
    'Brand Refresh': '#FBBF24',
  };
  return colors[name] || (status === 'On track' ? '#34D399' : status === 'At risk' ? '#F472B6' : '#FBBF24');
}

// Format date for display
function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

interface FormData {
  fullName: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  avatarColor: string;
  assignedProjectIds: string[];
}

export function UserForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditing = Boolean(id);

  const [formData, setFormData] = useState<FormData>({
    fullName: '',
    email: '',
    role: 'Member',
    status: 'Active',
    avatarColor: AVATAR_COLORS[0],
    assignedProjectIds: [],
  });

  const [_userData, setUserData] = useState<UserWithProjects | null>(null);
  const [projects, setProjects] = useState<ProjectWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const fetchData = async () => {
      try {
        const projectsData = await getProjects();
        setProjects(projectsData);

        if (id) {
          const userData = await getUser(id);
          setUserData(userData);
          setFormData({
            fullName: userData.fullName,
            email: userData.email,
            role: userData.role,
            status: userData.status,
            avatarColor: userData.avatarColor,
            assignedProjectIds: userData.assignedProjects.map(p => p.id),
          });
        }
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id]);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Full name is required';
    }
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Invalid email format';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    setSaving(true);
    try {
      if (isEditing && id) {
        const updateData: UserUpdate = {
          fullName: formData.fullName,
          email: formData.email,
          role: formData.role,
          status: formData.status,
          avatarColor: formData.avatarColor,
        };
        await updateUser(id, updateData);
        // Note: Project assignments would need separate API calls in a real app
      } else {
        const createData: UserCreate = {
          fullName: formData.fullName,
          email: formData.email,
          role: formData.role,
          status: formData.status,
          avatarColor: formData.avatarColor,
        };
        await createUser(createData);
      }
      navigate('/users');
    } catch (error) {
      console.error('Failed to save user:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    if (window.confirm('This will revoke access and unassign all projects. Are you sure?')) {
      try {
        await deleteUser(id);
        navigate('/users');
      } catch (error) {
        console.error('Failed to delete user:', error);
      }
    }
  };

  const toggleProject = (projectId: string) => {
    if (formData.assignedProjectIds.includes(projectId)) {
      setFormData({
        ...formData,
        assignedProjectIds: formData.assignedProjectIds.filter(id => id !== projectId),
      });
    } else {
      setFormData({
        ...formData,
        assignedProjectIds: [...formData.assignedProjectIds, projectId],
      });
    }
  };

  // Calculate assigned tasks total
  const assignmentSummary = useMemo(() => {
    const assignedProjects = projects.filter(p => formData.assignedProjectIds.includes(p.id));
    const totalTasks = assignedProjects.reduce((sum, p) => sum + p.totalTasks, 0);
    const projectNames = assignedProjects.map(p => p.name).join(', ');
    return {
      count: assignedProjects.length,
      total: projects.length,
      totalTasks,
      projectNames: projectNames || 'None',
    };
  }, [projects, formData.assignedProjectIds]);

  if (loading) {
    return (
      <div className="main-content">
        <div className="loading">Loading...</div>
      </div>
    );
  }

  return (
    <div className="main-content form-page">
      <header className="breadcrumb-header">
        <div className="breadcrumb">
          <Link to="/users" className="breadcrumb-link">Users</Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">
            {isEditing ? 'Edit user' : 'Add user'}
          </span>
        </div>
        <div className="breadcrumb-tabs">
          <button className={`breadcrumb-tab ${!isEditing ? 'active' : ''}`} disabled>
            Add
          </button>
          <button className={`breadcrumb-tab ${isEditing ? 'active' : ''}`} disabled>
            Edit
          </button>
        </div>
      </header>

      <div className="form-content">
        {/* Left Panel - User Details */}
        <div className="form-panel form-panel-left">
          <div className="form-panel-header">
            <h2 className="form-panel-title">User details</h2>
          </div>

          <div className="form-panel-body">
            <div className="form-group">
              <label className="form-label">Full name *</label>
              <input
                type="text"
                className={`form-input ${errors.fullName ? 'error' : ''}`}
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                placeholder="Enter full name"
              />
              {errors.fullName && <span className="text-danger" style={{ fontSize: '12px' }}>{errors.fullName}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Email *</label>
              <input
                type="email"
                className={`form-input ${errors.email ? 'error' : ''}`}
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="Enter email"
              />
              {errors.email && <span className="text-danger" style={{ fontSize: '12px' }}>{errors.email}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Role</label>
              <div className="radio-group">
                {ROLE_OPTIONS.map((role) => (
                  <div
                    key={role}
                    className={`radio-option ${formData.role === role ? 'selected' : ''}`}
                    onClick={() => setFormData({ ...formData, role })}
                  >
                    {role}
                  </div>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="form-input form-select"
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as UserStatus })}
              >
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Avatar color</label>
              <div className="avatar-color-picker">
                {AVATAR_COLORS.map((color) => (
                  <div
                    key={color}
                    className={`avatar-color-option ${formData.avatarColor === color ? 'selected' : ''}`}
                    style={{ backgroundColor: color }}
                    onClick={() => setFormData({ ...formData, avatarColor: color })}
                  />
                ))}
              </div>
            </div>

            {isEditing && (
              <div className="danger-zone" style={{ marginTop: '24px' }}>
                <div className="danger-zone-content">
                  <span className="danger-zone-title">Remove user</span>
                  <span className="danger-zone-description">
                    This will revoke access and unassign all projects.
                  </span>
                </div>
                <button className="btn btn-danger btn-sm" onClick={handleDelete}>
                  Remove
                </button>
              </div>
            )}
          </div>

          <div className="form-panel-footer">
            <button className="btn btn-secondary btn-lg" onClick={() => navigate('/users')}>
              Cancel
            </button>
            <button className="btn btn-primary btn-lg" onClick={handleSubmit} disabled={saving}>
              {saving ? 'Saving...' : 'Save user'}
            </button>
          </div>
        </div>

        {/* Right Panel - Project Assignment */}
        <div className="form-panel form-panel-right">
          <div className="form-panel-header">
            <h2 className="form-panel-title">Assign projects</h2>
            <span className="form-panel-subtitle">
              {assignmentSummary.count} of {assignmentSummary.total} assigned
            </span>
          </div>

          <div className="form-panel-body">
            <div className="project-list">
              {projects.map((project) => {
                const isSelected = formData.assignedProjectIds.includes(project.id);
                return (
                  <div
                    key={project.id}
                    className={`project-list-item ${isSelected ? 'selected' : 'unselected'}`}
                    onClick={() => toggleProject(project.id)}
                  >
                    <div
                      className="project-list-icon"
                      style={{ backgroundColor: getProjectColor(project.name, project.status) }}
                    />
                    <span className="project-list-name">{project.name}</span>
                    <div className="project-list-meta">
                      <span className={`status-badge ${getStatusClass(project.status)}`} style={{ opacity: isSelected ? 1 : 0.5 }}>
                        {project.status}
                      </span>
                      <span className="project-list-date">{formatDate(project.dueDate)}</span>
                      <span className="project-list-tasks">{project.completedTasks}/{project.totalTasks} tasks</span>
                      <div className={`project-list-toggle ${isSelected ? 'on' : 'off'}`} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="assignment-summary" style={{ marginTop: '24px' }}>
              <div className="assignment-info">
                <span className="assignment-label">Assigned to</span>
                <span className="assignment-value">{assignmentSummary.projectNames}</span>
              </div>
              <div className="assignment-tasks">
                <span className="assignment-tasks-label">Total tasks assigned</span>
                <span className="assignment-tasks-value">{assignmentSummary.totalTasks}</span>
              </div>
            </div>
          </div>

          <div className="form-panel-footer">
            <button className="btn btn-secondary btn-lg" onClick={() => navigate('/users')}>
              Cancel
            </button>
            <button className="btn btn-primary btn-lg" onClick={handleSubmit} disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
