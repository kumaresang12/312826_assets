import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { Project, ProjectCreate, ProjectUpdate, UserWithProjects, ProjectStatus } from '../types';
import { getProject, createProject, updateProject, deleteProject, getUsers } from '../api-client';
import ConfirmModal from './ConfirmModal';

const statusOptions: { value: ProjectStatus; label: string }[] = [
  { value: 'planning', label: 'Planning' },
  { value: 'on_track', label: 'On track' },
  { value: 'at_risk', label: 'At risk' },
  { value: 'overdue', label: 'Overdue' },
];

export default function ProjectFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [project, setProject] = useState<Project | null>(null);
  const [users, setUsers] = useState<UserWithProjects[]>([]);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [showMemberDropdown, setShowMemberDropdown] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('planning');
  const [dueDate, setDueDate] = useState('');
  const [memberIds, setMemberIds] = useState<string[]>([]);

  useEffect(() => {
    loadData();
  }, [id]);

  async function loadData() {
    try {
      const usersData = await getUsers();
      // Filter out pending users
      setUsers(usersData.filter((u) => u.status !== 'pending'));

      if (id) {
        const projectData = await getProject(id);
        setProject(projectData);
        setName(projectData.name);
        setDescription(projectData.description || '');
        setStatus(projectData.status);
        setDueDate(projectData.due_date || '');
        setMemberIds(projectData.members.map((m) => m.id));
      }
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;

    setSaving(true);
    try {
      if (isEdit && id) {
        const data: ProjectUpdate = {
          name,
          description: description || undefined,
          status,
          due_date: dueDate || null,
          member_ids: memberIds,
        };
        await updateProject(id, data);
      } else {
        const data: ProjectCreate = {
          name,
          description: description || undefined,
          status,
          due_date: dueDate || null,
          member_ids: memberIds,
        };
        await createProject(data);
      }
      navigate('/projects');
    } catch (error) {
      console.error('Failed to save project:', error);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!id) return;
    try {
      await deleteProject(id);
      navigate('/projects');
    } catch (error) {
      console.error('Failed to delete project:', error);
    }
  }

  function addMember(userId: string) {
    if (!memberIds.includes(userId)) {
      setMemberIds([...memberIds, userId]);
    }
    setShowMemberDropdown(false);
  }

  function removeMember(userId: string) {
    setMemberIds(memberIds.filter((id) => id !== userId));
  }

  const selectedMembers = users.filter((u) => memberIds.includes(u.id));
  const availableMembers = users.filter((u) => !memberIds.includes(u.id));

  if (loading) {
    return <div className="loading-state">Loading...</div>;
  }

  return (
    <div className="form-page">
      {/* Breadcrumb */}
      <div className="form-breadcrumb">
        <Link to="/projects" className="form-breadcrumb-link">
          Projects
        </Link>
        <span className="form-breadcrumb-separator">/</span>
        <span className="form-breadcrumb-current">
          {isEdit ? `Edit — ${project?.name}` : 'Create'}
        </span>
      </div>

      {/* Form Content */}
      <div className="form-content">
        <div className="form-container">
          <form onSubmit={handleSubmit}>
            <div className="form-card">
              {/* Header */}
              <div className="form-card-header">
                <h2 className="form-card-title">Project details</h2>
                <div className="form-card-tabs">
                  <span className={`form-card-tab ${isEdit ? 'active' : ''}`}>Update</span>
                  <span className={`form-card-tab ${!isEdit ? 'active' : ''}`}>Create</span>
                </div>
              </div>

              {/* Body */}
              <div className="form-card-body">
                {/* Project Name */}
                <div className="form-group">
                  <label className="form-label">Project name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter project name"
                    required
                  />
                </div>

                {/* Description */}
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-input form-textarea"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Enter project description"
                  />
                </div>

                {/* Status & Due Date */}
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-input form-select"
                      value={status}
                      onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                    >
                      {statusOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Due date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                    />
                  </div>
                </div>

                {/* Members */}
                <div className="form-group">
                  <label className="form-label">Members</label>
                  <div className="members-input" style={{ position: 'relative' }}>
                    {selectedMembers.map((member) => (
                      <div
                        key={member.id}
                        className="member-tag"
                        style={{ backgroundColor: member.avatar_color }}
                        onClick={() => removeMember(member.id)}
                        title={`Click to remove ${member.full_name}`}
                      >
                        {member.initials}
                      </div>
                    ))}
                    <button
                      type="button"
                      className="add-member-btn"
                      onClick={() => setShowMemberDropdown(!showMemberDropdown)}
                    >
                      +
                    </button>
                    <span className="add-member-placeholder">Add member…</span>

                    {showMemberDropdown && availableMembers.length > 0 && (
                      <div className="member-search-dropdown">
                        {availableMembers.map((user) => (
                          <div
                            key={user.id}
                            className="member-search-option"
                            onClick={() => addMember(user.id)}
                          >
                            <div
                              className="user-avatar"
                              style={{ backgroundColor: user.avatar_color }}
                            >
                              {user.initials}
                            </div>
                            <span>{user.full_name}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Task Summary (Edit mode only) */}
                {isEdit && project && (
                  <div className="task-summary">
                    <div className="task-summary-label">Task summary</div>
                    <div className="task-summary-stats">
                      <span className="task-summary-stat">
                        {project.task_stats.completed} completed
                      </span>
                      <span className="task-summary-stat">
                        {project.task_stats.in_progress} in progress
                      </span>
                      <span className="task-summary-stat overdue">
                        {project.task_stats.overdue} overdue
                      </span>
                    </div>
                    <div className="task-summary-bar">
                      <div
                        className="task-summary-bar-fill"
                        style={{ width: `${project.progress}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Danger Zone (Edit mode only) */}
                {isEdit && (
                  <div className="danger-zone" style={{ marginTop: '24px' }}>
                    <div className="danger-zone-content">
                      <div className="danger-zone-title">Danger zone</div>
                      <div className="danger-zone-text">
                        Deleting this project will permanently remove all tasks and data.
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => setDeleteModalOpen(true)}
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="form-card-footer">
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
                  disabled={!name.trim() || saving}
                >
                  {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create project'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModalOpen}
        title="Delete Project"
        message={`Are you sure you want to delete "${project?.name}"? This will permanently remove all tasks and data.`}
        confirmText="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteModalOpen(false)}
      />
    </div>
  );
}
