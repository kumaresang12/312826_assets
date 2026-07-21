import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  getUser,
  createUser,
  updateUser,
  deleteUser,
  getProjects,
  updateUserProjects,
} from '../api-client';
import type {
  UserCreate,
  UserUpdate,
  UserRole,
  UserStatus,
  ProjectWithDetails,
  ProjectStatus,
} from '../types';

const avatarColors = [
  '#818CF8', // indigo
  '#F472B6', // pink
  '#34D399', // green
  '#FBBF24', // yellow
  '#60A5FA', // blue
  '#F87171', // red
];

const statusOptions: UserStatus[] = ['Active', 'Pending'];

// Get status badge class
const getStatusClass = (status: ProjectStatus): string => {
  switch (status) {
    case 'On track':
      return 'badge-on-track';
    case 'At risk':
      return 'badge-at-risk';
    case 'Planning':
      return 'badge-planning';
    case 'Overdue':
      return 'badge-overdue';
    default:
      return 'badge-planning';
  }
};

// Format date for display
const formatDate = (dateStr: string | null): string => {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export default function UserForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);

  const [loading, setLoading] = useState(isEditMode);
  const [saving, setSaving] = useState(false);
  const [allProjects, setAllProjects] = useState<ProjectWithDetails[]>([]);
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  // Form state
  const [formData, setFormData] = useState<{
    full_name: string;
    email: string;
    role: UserRole;
    status: UserStatus;
    avatar_color: string;
  }>({
    full_name: '',
    email: '',
    role: 'Member',
    status: 'Pending',
    avatar_color: '#818CF8',
  });

  const [assignedProjectIds, setAssignedProjectIds] = useState<string[]>([]);
  const [errors, setErrors] = useState<{ full_name?: string; email?: string }>({});

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch all projects for assignment
        const projectsResponse = await getProjects();
        setAllProjects(projectsResponse.projects);

        // Fetch user data if editing
        if (id) {
          const userData = await getUser(id);
          setFormData({
            full_name: userData.full_name,
            email: userData.email,
            role: userData.role,
            status: userData.status,
            avatar_color: userData.avatar_color,
          });
          setAssignedProjectIds(userData.assigned_project_ids);
        }
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id]);

  const validateEmail = (email: string): boolean => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  };

  const handleSubmit = async () => {
    // Validate
    const newErrors: { full_name?: string; email?: string } = {};

    if (!formData.full_name.trim()) {
      newErrors.full_name = 'Full name is required';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!validateEmail(formData.email)) {
      newErrors.email = 'Please enter a valid email';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setSaving(true);

    try {
      if (isEditMode && id) {
        const updateData: UserUpdate = {
          full_name: formData.full_name,
          email: formData.email,
          role: formData.role,
          status: formData.status,
          avatar_color: formData.avatar_color,
        };
        await updateUser(id, updateData);
        await updateUserProjects(id, { project_ids: assignedProjectIds });
      } else {
        const createData: UserCreate = {
          full_name: formData.full_name,
          email: formData.email,
          role: formData.role,
          status: formData.status,
          avatar_color: formData.avatar_color,
        };
        const newUser = await createUser(createData);
        // Assign projects to new user
        await updateUserProjects(newUser.id, { project_ids: assignedProjectIds });
      }
      navigate('/users');
    } catch (error) {
      console.error('Failed to save user:', error);
      if (error instanceof Error && error.message.includes('already exists')) {
        setErrors({ email: 'A user with this email already exists' });
      }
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

  const toggleProjectAssignment = (projectId: string) => {
    setAssignedProjectIds((prev) =>
      prev.includes(projectId)
        ? prev.filter((id) => id !== projectId)
        : [...prev, projectId]
    );
  };

  // Calculate total tasks assigned from selected projects
  const totalTasksAssigned = assignedProjectIds.reduce((total, projId) => {
    const proj = allProjects.find((p) => p.id === projId);
    return total + (proj?.task_summary.total || 0);
  }, 0);

  // Get assigned project names
  const assignedProjectNames = assignedProjectIds
    .map((projId) => allProjects.find((p) => p.id === projId)?.name)
    .filter((name): name is string => Boolean(name));

  if (loading) {
    return (
      <div className="main-content">
        <div className="loading">Loading...</div>
      </div>
    );
  }

  return (
    <div className="main-content form-page">
      <header className="form-page-header">
        <div className="form-breadcrumb">
          <Link to="/users" className="form-breadcrumb-link">
            Users
          </Link>
          <span className="form-breadcrumb-separator">/</span>
          <span className="form-breadcrumb-current">
            {isEditMode ? 'Edit user' : 'Add user'}
          </span>
        </div>
        <div className="form-mode-toggle">
          <button
            className={`form-mode-btn ${!isEditMode ? 'active' : ''}`}
            disabled
          >
            Add
          </button>
          <button
            className={`form-mode-btn ${isEditMode ? 'active' : ''}`}
            disabled
          >
            Edit
          </button>
        </div>
      </header>

      <div className="form-page-content">
        {/* Left Panel: User Details */}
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
                value={formData.full_name}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, full_name: e.target.value }))
                }
                placeholder="Enter full name"
              />
              {errors.full_name && (
                <span style={{ color: 'var(--color-error)', fontSize: '12px' }}>
                  {errors.full_name}
                </span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Email *</label>
              <input
                type="email"
                className="form-input"
                value={formData.email}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, email: e.target.value }))
                }
                placeholder="Enter email address"
              />
              {errors.email && (
                <span style={{ color: 'var(--color-error)', fontSize: '12px' }}>
                  {errors.email}
                </span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Role</label>
              <div className="role-toggle">
                <div
                  className={`role-option ${
                    formData.role === 'Admin' ? 'active' : ''
                  }`}
                  onClick={() =>
                    setFormData((prev) => ({ ...prev, role: 'Admin' }))
                  }
                >
                  Admin
                </div>
                <div
                  className={`role-option ${
                    formData.role === 'Member' ? 'active' : ''
                  }`}
                  onClick={() =>
                    setFormData((prev) => ({ ...prev, role: 'Member' }))
                  }
                >
                  Member
                </div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="form-input form-select"
                value={formData.status}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    status: e.target.value as UserStatus,
                  }))
                }
              >
                {statusOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Avatar color</label>
              <div className="color-picker">
                {avatarColors.map((color) => (
                  <div
                    key={color}
                    className={`color-option ${
                      formData.avatar_color === color ? 'active' : ''
                    }`}
                    style={{ backgroundColor: color }}
                    onClick={() =>
                      setFormData((prev) => ({ ...prev, avatar_color: color }))
                    }
                  />
                ))}
              </div>
            </div>

            {/* Danger Zone - only show in edit mode */}
            {isEditMode && (
              <div className="danger-zone">
                <div className="danger-zone-content">
                  <h4>Remove user</h4>
                  <p>This will revoke access and unassign all projects.</p>
                </div>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => setDeleteConfirm(true)}
                >
                  Remove
                </button>
              </div>
            )}
          </div>

          <div className="form-card-footer">
            <Link to="/users" className="btn btn-secondary">
              Cancel
            </Link>
            <button
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save user'}
            </button>
          </div>
        </div>

        {/* Right Panel: Assign Projects */}
        <div className="form-card" style={{ flex: 1 }}>
          <div className="form-card-header">
            <h2 className="form-card-title">Assign projects</h2>
            <span className="form-card-subtitle">
              {assignedProjectIds.length} of {allProjects.length} assigned
            </span>
          </div>

          <div className="form-card-body" style={{ paddingBottom: 0 }}>
            <div className="project-assignment-list">
              {allProjects.map((project) => {
                const isSelected = assignedProjectIds.includes(project.id);
                return (
                  <div
                    key={project.id}
                    className={`project-assignment-item ${
                      isSelected ? 'selected' : ''
                    }`}
                    onClick={() => toggleProjectAssignment(project.id)}
                  >
                    <div
                      className="project-assignment-color"
                      style={{
                        backgroundColor:
                          project.members[0]?.avatar_color || '#6366F1',
                      }}
                    />
                    <span className="project-assignment-name">
                      {project.name}
                    </span>
                    <span
                      className={`badge ${getStatusClass(project.status)} project-assignment-status`}
                    >
                      {project.status}
                    </span>
                    <span className="project-assignment-due">
                      {formatDate(project.due_date)}
                    </span>
                    <span className="project-assignment-tasks">
                      {project.task_summary.completed}/{project.task_summary.total} tasks
                    </span>
                    <div className="project-assignment-toggle">
                      <div className="project-assignment-toggle-knob" />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Assignment Summary */}
            <div className="assignment-summary" style={{ marginTop: '16px' }}>
              <div className="assignment-summary-left">
                <span className="assignment-summary-label">Assigned to</span>
                <span className="assignment-summary-value">
                  {assignedProjectNames.length > 0
                    ? assignedProjectNames.join(', ')
                    : 'No projects assigned'}
                </span>
              </div>
              <div className="assignment-summary-right">
                <span className="assignment-summary-tasks-label">
                  Total tasks assigned
                </span>
                <span className="assignment-summary-tasks-value">
                  {totalTasksAssigned}
                </span>
              </div>
            </div>
          </div>

          <div className="form-card-footer">
            <Link to="/users" className="btn btn-secondary">
              Cancel
            </Link>
            <button
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={saving}
            >
              Save
            </button>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">Remove User</h3>
            <p className="modal-message">
              Are you sure you want to remove this user? This action will revoke
              their access and unassign them from all projects.
            </p>
            <div className="modal-actions">
              <button
                className="btn btn-secondary"
                onClick={() => setDeleteConfirm(false)}
              >
                Cancel
              </button>
              <button className="btn btn-danger" onClick={handleDelete}>
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
