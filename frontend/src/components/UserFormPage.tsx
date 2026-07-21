import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { UserWithProjects, UserCreate, UserUpdate, Project, UserRole, UserStatus } from '../types';
import { getUser, createUser, updateUser, deleteUser, getProjects } from '../api-client';
import ConfirmModal from './ConfirmModal';

const avatarColors = [
  '#818CF8', '#F472B6', '#34D399', '#FBBF24', '#60A5FA', '#F87171',
];

const statusOptions: { value: UserStatus; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'pending', label: 'Pending' },
  { value: 'inactive', label: 'Inactive' },
];

export default function UserFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState<UserWithProjects | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  // Form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('member');
  const [status, setStatus] = useState<UserStatus>('active');
  const [avatarColor, setAvatarColor] = useState(avatarColors[0]);
  const [projectIds, setProjectIds] = useState<string[]>([]);

  useEffect(() => {
    loadData();
  }, [id]);

  async function loadData() {
    try {
      const projectsData = await getProjects();
      setProjects(projectsData);

      if (id) {
        const userData = await getUser(id);
        setUser(userData);
        setFullName(userData.full_name);
        setEmail(userData.email);
        setRole(userData.role);
        setStatus(userData.status);
        setAvatarColor(userData.avatar_color);
        setProjectIds(userData.assigned_projects.map((p) => p.id));
      }
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) return;

    setSaving(true);
    try {
      if (isEdit && id) {
        const data: UserUpdate = {
          full_name: fullName,
          email,
          role,
          status,
          avatar_color: avatarColor,
          project_ids: projectIds,
        };
        await updateUser(id, data);
      } else {
        const data: UserCreate = {
          full_name: fullName,
          email,
          role,
          status,
          avatar_color: avatarColor,
          project_ids: projectIds,
        };
        await createUser(data);
      }
      navigate('/users');
    } catch (error) {
      console.error('Failed to save user:', error);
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
    if (projectIds.includes(projectId)) {
      setProjectIds(projectIds.filter((id) => id !== projectId));
    } else {
      setProjectIds([...projectIds, projectId]);
    }
  }

  const assignedProjects = projects.filter((p) => projectIds.includes(p.id));
  const totalTasks = assignedProjects.reduce(
    (sum, p) => sum + p.task_stats.total,
    0
  );

  if (loading) {
    return <div className="loading-state">Loading...</div>;
  }

  return (
    <div className="form-page">
      {/* Breadcrumb */}
      <div className="form-breadcrumb">
        <Link to="/users" className="form-breadcrumb-link">
          Users
        </Link>
        <span className="form-breadcrumb-separator">/</span>
        <span className="form-breadcrumb-current">Add / Edit user</span>
      </div>

      {/* Form Content */}
      <div className="form-content">
        <div className="form-two-column">
          {/* Left Column - User Details */}
          <div className="form-column-left">
            <form onSubmit={handleSubmit}>
              <div className="form-card">
                {/* Header */}
                <div className="form-card-header">
                  <h2 className="form-card-title">User details</h2>
                  <div className="form-card-tabs">
                    <span className={`form-card-tab ${!isEdit ? 'active' : ''}`}>Add</span>
                    <span className={`form-card-tab ${isEdit ? 'active' : ''}`}>Edit</span>
                  </div>
                </div>

                {/* Body */}
                <div className="form-card-body">
                  {/* Full Name */}
                  <div className="form-group">
                    <label className="form-label">Full name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter full name"
                      required
                    />
                  </div>

                  {/* Email */}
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

                  {/* Role */}
                  <div className="form-group">
                    <label className="form-label">Role</label>
                    <div className="radio-group">
                      <label
                        className={`radio-option ${role === 'admin' ? 'active' : ''}`}
                      >
                        <input
                          type="radio"
                          name="role"
                          value="admin"
                          checked={role === 'admin'}
                          onChange={() => setRole('admin')}
                        />
                        Admin
                      </label>
                      <label
                        className={`radio-option ${role === 'member' ? 'active' : ''}`}
                      >
                        <input
                          type="radio"
                          name="role"
                          value="member"
                          checked={role === 'member'}
                          onChange={() => setRole('member')}
                        />
                        Member
                      </label>
                    </div>
                  </div>

                  {/* Status */}
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-input form-select"
                      value={status}
                      onChange={(e) => setStatus(e.target.value as UserStatus)}
                    >
                      {statusOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Avatar Color */}
                  <div className="form-group">
                    <label className="form-label">Avatar color</label>
                    <div className="color-picker">
                      {avatarColors.map((color) => (
                        <div
                          key={color}
                          className={`color-swatch ${avatarColor === color ? 'selected' : ''}`}
                          style={{ backgroundColor: color }}
                          onClick={() => setAvatarColor(color)}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Danger Zone (Edit mode only) */}
                  {isEdit && (
                    <div className="danger-zone" style={{ marginTop: '24px' }}>
                      <div className="danger-zone-content">
                        <div className="danger-zone-title">Remove user</div>
                        <div className="danger-zone-text">
                          This will revoke access and unassign all projects.
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => setDeleteModalOpen(true)}
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div className="form-card-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => navigate('/users')}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={!fullName.trim() || !email.trim() || saving}
                  >
                    {saving ? 'Saving...' : 'Save user'}
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* Right Column - Project Assignment */}
          <div className="form-column-right">
            <div className="assignment-panel">
              {/* Header */}
              <div className="assignment-panel-header">
                <h3 className="assignment-panel-title">Assign projects</h3>
                <span className="assignment-panel-count">
                  {projectIds.length} of {projects.length} assigned
                </span>
              </div>

              {/* Projects List */}
              <div className="assignment-panel-body">
                {projects.map((project) => {
                  const isSelected = projectIds.includes(project.id);
                  return (
                    <div
                      key={project.id}
                      className={`assignment-item ${isSelected ? 'selected' : 'not-selected'}`}
                      onClick={() => toggleProject(project.id)}
                    >
                      <input
                        type="checkbox"
                        className="assignment-checkbox"
                        checked={isSelected}
                        onChange={() => toggleProject(project.id)}
                      />
                      <div className="assignment-item-content">
                        <span className="assignment-item-name">{project.name}</span>
                        <div className="assignment-item-meta">
                          <span className={`status-badge ${project.status}`}>
                            {project.status === 'on_track'
                              ? 'On track'
                              : project.status === 'at_risk'
                              ? 'At risk'
                              : project.status === 'overdue'
                              ? 'Overdue'
                              : 'Planning'}
                          </span>
                          <span className="assignment-item-date">
                            {project.due_date
                              ? new Date(project.due_date).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                })
                              : '—'}
                          </span>
                          <span className="assignment-item-tasks">
                            {project.task_stats.completed}/{project.task_stats.total} tasks
                          </span>
                        </div>
                      </div>
                      <div className={`assignment-toggle ${isSelected ? 'active' : ''}`} />
                    </div>
                  );
                })}
              </div>

              {/* Summary */}
              <div className="assignment-summary">
                <div className="assignment-summary-left">
                  <span className="assignment-summary-label">Assigned to</span>
                  <span className="assignment-summary-value">
                    {assignedProjects.length > 0
                      ? assignedProjects.map((p) => p.name).join(', ')
                      : 'No projects assigned'}
                  </span>
                </div>
                <div className="assignment-summary-right">
                  <span className="assignment-summary-label">Total tasks assigned</span>
                  <span className="assignment-summary-total">{totalTasks}</span>
                </div>
              </div>

              {/* Footer */}
              <div className="form-card-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => navigate('/users')}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => handleSubmit({ preventDefault: () => {} } as React.FormEvent)}
                  disabled={!fullName.trim() || !email.trim() || saving}
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModalOpen}
        title="Remove User"
        message={`Are you sure you want to remove "${user?.full_name}"? This will revoke access and unassign all projects.`}
        confirmText="Remove"
        onConfirm={handleDelete}
        onCancel={() => setDeleteModalOpen(false)}
      />
    </div>
  );
}
