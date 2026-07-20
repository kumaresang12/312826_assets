import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import type { ProjectResponse, ProjectUpdateInput, ProjectMemberResponse, UserListItem, ProjectStatus } from '../types';
import { getProject, updateProject, deleteProject, listUsers, addProjectMember, removeProjectMember } from '../api-client';

const STATUS_OPTIONS: { value: ProjectStatus; label: string }[] = [
  { value: 'planning', label: 'Planning' },
  { value: 'on_track', label: 'On track' },
  { value: 'at_risk', label: 'At risk' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'completed', label: 'Completed' },
];

export function ProjectEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [project, setProject] = useState<ProjectResponse | null>(null);
  const [formData, setFormData] = useState<ProjectUpdateInput>({
    name: '',
    description: '',
    status: 'planning',
    due_date: null,
  });
  const [members, setMembers] = useState<ProjectMemberResponse[]>([]);
  const [allUsers, setAllUsers] = useState<UserListItem[]>([]);
  const [showMemberPicker, setShowMemberPicker] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    async function loadData() {
      try {
        setLoading(true);
        const [projectData, usersData] = await Promise.all([
          getProject(id!),
          listUsers({ page_size: 100 }),
        ]);
        setProject(projectData);
        setFormData({
          name: projectData.name,
          description: projectData.description || '',
          status: projectData.status,
          due_date: projectData.due_date,
        });
        setMembers(projectData.members);
        setAllUsers(usersData.items);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load project');
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [id]);

  const handleInputChange = (field: keyof ProjectUpdateInput, value: string | null) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleAddMember = async (userId: string) => {
    if (!id) return;
    try {
      await addProjectMember(id, userId);
      const user = allUsers.find(u => u.id === userId);
      if (user) {
        const newMember: ProjectMemberResponse = {
          id: user.id,
          full_name: user.full_name,
          email: user.email,
          avatar_color: user.avatar_color,
          initials: user.initials,
        };
        setMembers(prev => [...prev, newMember]);
      }
      setShowMemberPicker(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add member');
    }
  };

  const handleRemoveMember = async (userId: string) => {
    if (!id) return;
    try {
      await removeProjectMember(id, userId);
      setMembers(prev => prev.filter(m => m.id !== userId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove member');
    }
  };

  const handleSave = async () => {
    if (!id) return;
    try {
      setSaving(true);
      await updateProject(id, {
        ...formData,
        member_ids: members.map(m => m.id),
      });
      navigate('/projects');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save project');
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    if (!window.confirm('Delete project and all tasks? This action cannot be undone.')) {
      return;
    }
    try {
      await deleteProject(id);
      navigate('/projects');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete project');
    }
  };

  const handleCancel = () => {
    navigate('/projects');
  };

  const formatDate = (dateStr: string | null | undefined): string => {
    if (!dateStr) return '';
    return dateStr;
  };

  const availableUsers = allUsers.filter(
    user => !members.some(m => m.id === user.id) && user.status === 'active'
  );

  if (loading) {
    return (
      <div className="page-content">
        <div className="edit-page-header">
          <div className="breadcrumb">
            <Link to="/projects" className="breadcrumb-link">Projects</Link>
            <span className="breadcrumb-separator"> / </span>
            <span className="breadcrumb-current">Loading...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error && !project) {
    return (
      <div className="page-content">
        <div className="edit-page-header">
          <div className="breadcrumb">
            <Link to="/projects" className="breadcrumb-link">Projects</Link>
            <span className="breadcrumb-separator"> / </span>
            <span className="breadcrumb-current">Error</span>
          </div>
        </div>
        <div className="edit-form-container">
          <div className="error-message">{error}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-content">
      <div className="edit-page-header">
        <div className="breadcrumb">
          <Link to="/projects" className="breadcrumb-link">Projects</Link>
          <span className="breadcrumb-separator"> / </span>
          <span className="breadcrumb-current">Edit — {project?.name}</span>
        </div>
      </div>

      <div className="edit-form-wrapper">
        <div className="edit-form-container">
          <div className="edit-form-header">
            <h2 className="edit-form-title">Project details</h2>
            <div className="edit-form-tabs">
              <div className="edit-tab active">Update</div>
              <div className="edit-tab">Create</div>
            </div>
          </div>

          <div className="edit-form-body">
            {error && <div className="error-message">{error}</div>}

            <div className="form-group">
              <label className="form-label">Project name *</label>
              <input
                type="text"
                className="form-input form-input-focused"
                value={formData.name || ''}
                onChange={(e) => handleInputChange('name', e.target.value)}
                placeholder="Enter project name"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                value={formData.description || ''}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="Enter project description"
                rows={3}
              />
            </div>

            <div className="form-row">
              <div className="form-group form-group-half">
                <label className="form-label">Status</label>
                <div className="form-select-wrapper">
                  <select
                    className="form-select"
                    value={formData.status || 'planning'}
                    onChange={(e) => handleInputChange('status', e.target.value as ProjectStatus)}
                  >
                    {STATUS_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                  <span className="form-select-status">
                    <span className={`status-badge-small ${formData.status}`}>
                      {STATUS_OPTIONS.find(o => o.value === formData.status)?.label}
                    </span>
                  </span>
                </div>
              </div>

              <div className="form-group form-group-half-large">
                <label className="form-label">Due date</label>
                <div className="form-input-icon-wrapper">
                  <input
                    type="date"
                    className="form-input"
                    value={formatDate(formData.due_date)}
                    onChange={(e) => handleInputChange('due_date', e.target.value || null)}
                  />
                  <span className="form-input-icon">📅</span>
                </div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Members</label>
              <div className="members-input">
                <div className="members-list">
                  {members.map(member => (
                    <div
                      key={member.id}
                      className="member-chip"
                      style={{ backgroundColor: member.avatar_color }}
                      title={member.full_name}
                    >
                      {member.initials}
                      <button
                        className="member-chip-remove"
                        onClick={() => handleRemoveMember(member.id)}
                        type="button"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  <div className="add-member-wrapper">
                    <button
                      className="add-member-btn"
                      onClick={() => setShowMemberPicker(!showMemberPicker)}
                      type="button"
                    >
                      +
                    </button>
                    <span className="add-member-text">Add member…</span>
                    {showMemberPicker && availableUsers.length > 0 && (
                      <div className="member-picker-dropdown">
                        {availableUsers.map(user => (
                          <button
                            key={user.id}
                            className="member-picker-item"
                            onClick={() => handleAddMember(user.id)}
                            type="button"
                          >
                            <div
                              className="member-picker-avatar"
                              style={{ backgroundColor: user.avatar_color }}
                            >
                              {user.initials}
                            </div>
                            <div className="member-picker-info">
                              <div className="member-picker-name">{user.full_name}</div>
                              <div className="member-picker-email">{user.email}</div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="task-summary-box">
              <div className="task-summary-label">Task summary</div>
              <div className="task-summary-stats">
                <span className="task-stat">{project?.task_summary.completed || 0} completed</span>
                <span className="task-stat">{project?.task_summary.in_progress || 0} in progress</span>
                <span className="task-stat task-stat-overdue">{project?.task_summary.overdue || 0} overdue</span>
              </div>
              <div className="task-progress-bar">
                <div
                  className="task-progress-fill"
                  style={{ width: `${project?.progress || 0}%` }}
                />
              </div>
            </div>

            <div className="danger-zone">
              <div className="danger-zone-content">
                <div>
                  <div className="danger-zone-title">Danger zone</div>
                  <div className="danger-zone-text">
                    Deleting this project will permanently remove all tasks and data.
                  </div>
                </div>
                <button
                  className="btn btn-danger"
                  onClick={handleDelete}
                  type="button"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>

          <div className="edit-form-footer">
            <button
              className="btn btn-secondary"
              onClick={handleCancel}
              type="button"
            >
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={handleSave}
              disabled={saving || !formData.name}
              type="button"
            >
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}