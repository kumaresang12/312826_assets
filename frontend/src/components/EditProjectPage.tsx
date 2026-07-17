import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  get_project,
  create_project,
  update_project,
  delete_project,
  list_users,
  add_project_member,
  remove_project_member,
} from '../api-client';
import type {
  ProjectStatus,
  CreateProjectRequest,
  UpdateProjectRequest,
  UserListItem,
  ProjectMemberDetail,
} from '../types';

function getInitials(name: string | null, email: string): string {
  if (name) {
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  }
  return email.substring(0, 2).toUpperCase();
}

function formatStatus(status: ProjectStatus): string {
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
}

export default function EditProjectPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);

  const [loading, setLoading] = useState(isEditMode);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('planning');
  const [dueDate, setDueDate] = useState('');
  const [members, setMembers] = useState<ProjectMemberDetail[]>([]);
  const [taskSummary, setTaskSummary] = useState({ total: 0, completed: 0, in_progress: 0, overdue: 0 });

  const [availableUsers, setAvailableUsers] = useState<UserListItem[]>([]);
  const [showMemberDropdown, setShowMemberDropdown] = useState(false);
  const [memberSearch, setMemberSearch] = useState('');

  useEffect(() => {
    if (isEditMode && id) {
      loadProject(id);
    }
    loadUsers();
  }, [id, isEditMode]);

  async function loadProject(projectId: string) {
    try {
      setLoading(true);
      setError(null);
      const project = await get_project(projectId);
      setName(project.name);
      setDescription(project.description || '');
      setStatus(project.status);
      setDueDate(project.due_date || '');
      setMembers(project.members);
      setTaskSummary(project.task_summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load project');
    } finally {
      setLoading(false);
    }
  }

  async function loadUsers() {
    try {
      const response = await list_users({ page_size: 100 });
      setAvailableUsers(response.items);
    } catch (err) {
      console.error('Failed to load users:', err);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError('Project name is required');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const memberIds = members.map((m) => m.id);

      if (isEditMode && id) {
        const updateData: UpdateProjectRequest = {
          name: name.trim(),
          description: description.trim() || null,
          status,
          due_date: dueDate || null,
          member_ids: memberIds,
        };
        await update_project(id, updateData);
      } else {
        const createData: CreateProjectRequest = {
          name: name.trim(),
          description: description.trim() || null,
          status,
          due_date: dueDate || null,
          member_ids: memberIds,
        };
        await create_project(createData);
      }
      navigate('/projects');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save project');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!id) return;
    if (
      !window.confirm(
        'Deleting this project will permanently remove all tasks and data. Are you sure?'
      )
    ) {
      return;
    }

    try {
      await delete_project(id);
      navigate('/projects');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete project');
    }
  }

  async function handleAddMember(user: UserListItem) {
    if (members.some((m) => m.id === user.id)) {
      setShowMemberDropdown(false);
      setMemberSearch('');
      return;
    }

    const newMember: ProjectMemberDetail = {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      avatar_color: user.avatar_color,
      assigned_at: new Date().toISOString(),
    };

    setMembers((prev) => [...prev, newMember]);

    if (isEditMode && id) {
      try {
        await add_project_member(id, user.id);
      } catch (err) {
        setMembers((prev) => prev.filter((m) => m.id !== user.id));
        setError(err instanceof Error ? err.message : 'Failed to add member');
      }
    }

    setShowMemberDropdown(false);
    setMemberSearch('');
  }

  async function handleRemoveMember(userId: string) {
    const previousMembers = [...members];
    setMembers((prev) => prev.filter((m) => m.id !== userId));

    if (isEditMode && id) {
      try {
        await remove_project_member(id, userId);
      } catch (err) {
        setMembers(previousMembers);
        setError(err instanceof Error ? err.message : 'Failed to remove member');
      }
    }
  }

  const filteredUsers = availableUsers.filter((user) => {
    if (members.some((m) => m.id === user.id)) return false;
    const search = memberSearch.toLowerCase();
    return (
      (user.full_name?.toLowerCase().includes(search) || false) ||
      user.email.toLowerCase().includes(search)
    );
  });

  const progress =
    taskSummary.total > 0
      ? Math.round((taskSummary.completed / taskSummary.total) * 100)
      : 0;

  if (loading) {
    return (
      <>
        <header className="header">
          <div className="breadcrumb">
            <Link to="/projects" className="breadcrumb-link">Projects</Link>
            <span className="breadcrumb-separator"> / </span>
            <span className="breadcrumb-current">Loading...</span>
          </div>
        </header>
        <main className="main-content">
          <div className="loading">Loading project...</div>
        </main>
      </>
    );
  }

  return (
    <>
      <header className="header">
        <div className="breadcrumb">
          <Link to="/projects" className="breadcrumb-link">Projects</Link>
          <span className="breadcrumb-separator"> / </span>
          <span className="breadcrumb-current">
            {isEditMode ? `Edit — ${name}` : 'New Project'}
          </span>
        </div>
      </header>

      <main className="main-content">
        <div className="form-container">
          <form onSubmit={handleSubmit}>
            <div className="form-header">
              <h2 className="form-title">Project details</h2>
              <div className="form-tabs">
                <span className={`form-tab ${isEditMode ? 'active' : ''}`}>Update</span>
                <span className={`form-tab ${!isEditMode ? 'active' : ''}`}>Create</span>
              </div>
            </div>

            {error && <div className="form-error">{error}</div>}

            <div className="form-group">
              <label className="form-label">Project name *</label>
              <input
                type="text"
                className="form-input form-input-focused"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={100}
                required
                placeholder="Enter project name"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={500}
                rows={3}
                placeholder="Describe your project"
              />
            </div>

            <div className="form-row">
              <div className="form-group form-group-half">
                <label className="form-label">Status</label>
                <div className="form-select-wrapper">
                  <select
                    className="form-select"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                  >
                    <option value="planning">Planning</option>
                    <option value="on_track">On track</option>
                    <option value="at_risk">At risk</option>
                    <option value="completed">Completed</option>
                  </select>
                  <span className="form-select-status">
                    <span className={`status-badge-small status-${status}`}>
                      {formatStatus(status)}
                    </span>
                  </span>
                  <span className="form-select-arrow">⌄</span>
                </div>
              </div>

              <div className="form-group form-group-large">
                <label className="form-label">Due date</label>
                <div className="form-input-wrapper">
                  <input
                    type="date"
                    className="form-input"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                  />
                  <span className="form-input-icon">📅</span>
                </div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Members</label>
              <div className="members-input">
                <div className="members-list">
                  {members.map((member) => (
                    <div
                      key={member.id}
                      className="member-chip"
                      style={{ backgroundColor: member.avatar_color || '#818CF8' }}
                    >
                      <span className="member-chip-initials">
                        {getInitials(member.full_name, member.email)}
                      </span>
                      <button
                        type="button"
                        className="member-chip-remove"
                        onClick={() => handleRemoveMember(member.id)}
                        title="Remove member"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  <div className="add-member-wrapper">
                    <button
                      type="button"
                      className="add-member-btn"
                      onClick={() => setShowMemberDropdown(!showMemberDropdown)}
                    >
                      +
                    </button>
                    <input
                      type="text"
                      className="add-member-input"
                      placeholder="Add member…"
                      value={memberSearch}
                      onChange={(e) => {
                        setMemberSearch(e.target.value);
                        setShowMemberDropdown(true);
                      }}
                      onFocus={() => setShowMemberDropdown(true)}
                    />
                    {showMemberDropdown && filteredUsers.length > 0 && (
                      <div className="member-dropdown">
                        {filteredUsers.slice(0, 5).map((user) => (
                          <button
                            key={user.id}
                            type="button"
                            className="member-dropdown-item"
                            onClick={() => handleAddMember(user)}
                          >
                            <div
                              className="member-dropdown-avatar"
                              style={{ backgroundColor: user.avatar_color || '#818CF8' }}
                            >
                              {getInitials(user.full_name, user.email)}
                            </div>
                            <div className="member-dropdown-info">
                              <span className="member-dropdown-name">
                                {user.full_name || user.email}
                              </span>
                              {user.full_name && (
                                <span className="member-dropdown-email">{user.email}</span>
                              )}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {isEditMode && (
              <div className="task-summary-box">
                <span className="task-summary-label">Task summary</span>
                <div className="task-summary-stats">
                  <span className="task-stat">{taskSummary.completed} completed</span>
                  <span className="task-stat">{taskSummary.in_progress} in progress</span>
                  <span className="task-stat task-stat-overdue">{taskSummary.overdue} overdue</span>
                </div>
                <div className="task-summary-progress">
                  <div className="task-progress-bar">
                    <div
                      className="task-progress-fill"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              </div>
            )}

            {isEditMode && (
              <div className="danger-zone">
                <div className="danger-zone-content">
                  <div>
                    <span className="danger-zone-title">Danger zone</span>
                    <p className="danger-zone-text">
                      Deleting this project will permanently remove all tasks and data.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={handleDelete}
                  >
                    Delete
                  </button>
                </div>
              </div>
            )}

            <div className="form-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => navigate('/projects')}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving}
              >
                {saving ? 'Saving...' : isEditMode ? 'Save changes' : 'Create'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </>
  );
}