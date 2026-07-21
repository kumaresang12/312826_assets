import { useState, useEffect, useRef } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  getProject,
  createProject,
  updateProject,
  deleteProject,
  getUsers,
} from '../api-client';
import type {
  ProjectWithDetails,
  ProjectCreate,
  ProjectUpdate,
  ProjectStatus,
  UserWithDetails,
  ProjectMember,
} from '../types';

const statusOptions: ProjectStatus[] = ['Planning', 'On track', 'At risk', 'Overdue'];

// Format date for input
const formatDateForInput = (dateStr: string | null): string => {
  if (!dateStr) return '';
  return dateStr.split('T')[0];
};

export default function ProjectForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);

  const [loading, setLoading] = useState(isEditMode);
  const [saving, setSaving] = useState(false);
  const [project, setProject] = useState<ProjectWithDetails | null>(null);
  const [allUsers, setAllUsers] = useState<UserWithDetails[]>([]);
  const [showMemberDropdown, setShowMemberDropdown] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const memberDropdownRef = useRef<HTMLDivElement>(null);

  // Form state
  const [formData, setFormData] = useState<{
    name: string;
    description: string;
    status: ProjectStatus;
    due_date: string;
    member_ids: string[];
  }>({
    name: '',
    description: '',
    status: 'Planning',
    due_date: '',
    member_ids: [],
  });

  const [errors, setErrors] = useState<{ name?: string }>({});

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch all users for member selection
        const usersResponse = await getUsers();
        setAllUsers(usersResponse.users.filter((u) => u.status === 'Active'));

        // Fetch project data if editing
        if (id) {
          const projectData = await getProject(id);
          setProject(projectData);
          setFormData({
            name: projectData.name,
            description: projectData.description || '',
            status: projectData.status,
            due_date: formatDateForInput(projectData.due_date),
            member_ids: projectData.members.map((m) => m.id),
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

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        memberDropdownRef.current &&
        !memberDropdownRef.current.contains(event.target as Node)
      ) {
        setShowMemberDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSubmit = async () => {
    // Validate
    if (!formData.name.trim()) {
      setErrors({ name: 'Project name is required' });
      return;
    }

    setErrors({});
    setSaving(true);

    try {
      if (isEditMode && id) {
        const updateData: ProjectUpdate = {
          name: formData.name,
          description: formData.description || null,
          status: formData.status,
          due_date: formData.due_date || null,
          member_ids: formData.member_ids,
        };
        await updateProject(id, updateData);
      } else {
        const createData: ProjectCreate = {
          name: formData.name,
          description: formData.description || null,
          status: formData.status,
          due_date: formData.due_date || null,
          member_ids: formData.member_ids,
        };
        await createProject(createData);
      }
      navigate('/');
    } catch (error) {
      console.error('Failed to save project:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    try {
      await deleteProject(id);
      navigate('/');
    } catch (error) {
      console.error('Failed to delete project:', error);
    }
  };

  const toggleMember = (userId: string) => {
    setFormData((prev) => ({
      ...prev,
      member_ids: prev.member_ids.includes(userId)
        ? prev.member_ids.filter((mid) => mid !== userId)
        : [...prev.member_ids, userId],
    }));
  };

  // Get selected members as ProjectMember objects
  const selectedMembers: ProjectMember[] = formData.member_ids
    .map((uid) => {
      const foundUser = allUsers.find((u) => u.id === uid);
      if (!foundUser) return null;
      return {
        id: foundUser.id,
        initials: foundUser.full_name
          .split(' ')
          .map((n) => n[0])
          .join('')
          .toUpperCase()
          .slice(0, 2),
        full_name: foundUser.full_name,
        avatar_color: foundUser.avatar_color,
      };
    })
    .filter((m): m is ProjectMember => m !== null);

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
          <Link to="/" className="form-breadcrumb-link">
            Projects
          </Link>
          <span className="form-breadcrumb-separator">/</span>
          <span className="form-breadcrumb-current">
            {isEditMode ? `Edit — ${project?.name || ''}` : 'Create project'}
          </span>
        </div>
        <div className="form-mode-toggle">
          <button
            className={`form-mode-btn ${isEditMode ? 'active' : ''}`}
            disabled
          >
            Update
          </button>
          <button
            className={`form-mode-btn ${!isEditMode ? 'active' : ''}`}
            disabled
          >
            Create
          </button>
        </div>
      </header>

      <div className="form-page-content" style={{ justifyContent: 'center' }}>
        <div className="form-card" style={{ width: '800px' }}>
          <div className="form-card-header">
            <h2 className="form-card-title">Project details</h2>
          </div>

          <div className="form-card-body">
            <div className="form-group">
              <label className="form-label">Project name *</label>
              <input
                type="text"
                className="form-input"
                value={formData.name}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Enter project name"
              />
              {errors.name && (
                <span style={{ color: 'var(--color-error)', fontSize: '12px' }}>
                  {errors.name}
                </span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-input form-textarea"
                value={formData.description}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                placeholder="Enter project description"
              />
            </div>

            <div style={{ display: 'flex', gap: '16px', marginBottom: '20px' }}>
              <div style={{ flex: 1 }}>
                <label className="form-label">Status</label>
                <select
                  className="form-input form-select"
                  value={formData.status}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      status: e.target.value as ProjectStatus,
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
              <div style={{ flex: 2 }}>
                <label className="form-label">Due date</label>
                <input
                  type="date"
                  className="form-input"
                  value={formData.due_date}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      due_date: e.target.value,
                    }))
                  }
                />
              </div>
            </div>

            <div className="form-group" style={{ position: 'relative' }}>
              <label className="form-label">Members</label>
              <div
                className="form-input"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  cursor: 'pointer',
                  padding: '8px 16px',
                }}
                onClick={() => setShowMemberDropdown(!showMemberDropdown)}
              >
                <div className="member-selector">
                  <div className="avatar-group">
                    {selectedMembers.map((member) => (
                      <div
                        key={member.id}
                        className="avatar avatar-md"
                        style={{ backgroundColor: member.avatar_color }}
                        title={member.full_name}
                      >
                        {member.initials}
                      </div>
                    ))}
                  </div>
                  <div className="add-member-btn">
                    <span className="add-member-icon">+</span>
                    <span>Add member…</span>
                  </div>
                </div>
              </div>

              {showMemberDropdown && (
                <div className="member-dropdown" ref={memberDropdownRef}>
                  {allUsers.map((u) => (
                    <div
                      key={u.id}
                      className={`member-dropdown-item ${
                        formData.member_ids.includes(u.id) ? 'selected' : ''
                      }`}
                      onClick={() => toggleMember(u.id)}
                    >
                      <div
                        className="avatar avatar-sm"
                        style={{ backgroundColor: u.avatar_color }}
                      >
                        {u.full_name
                          .split(' ')
                          .map((n) => n[0])
                          .join('')
                          .toUpperCase()
                          .slice(0, 2)}
                      </div>
                      <span>{u.full_name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Task Summary - only show in edit mode */}
            {isEditMode && project && (
              <div className="task-summary">
                <div className="task-summary-label">Task summary</div>
                <div className="task-summary-stats">
                  <span className="task-summary-stat">
                    {project.task_summary.completed} completed
                  </span>
                  <span className="task-summary-stat">
                    {project.task_summary.in_progress} in progress
                  </span>
                  <span className="task-summary-stat overdue">
                    {project.task_summary.overdue} overdue
                  </span>
                </div>
                <div className="task-summary-progress">
                  <div
                    className="task-summary-progress-fill"
                    style={{ width: `${project.progress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Danger Zone - only show in edit mode */}
            {isEditMode && (
              <div className="danger-zone" style={{ marginTop: '20px' }}>
                <div className="danger-zone-content">
                  <h4>Danger zone</h4>
                  <p>
                    Deleting this project will permanently remove all tasks and
                    data.
                  </p>
                </div>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => setDeleteConfirm(true)}
                >
                  Delete
                </button>
              </div>
            )}
          </div>

          <div className="form-card-footer">
            <Link to="/" className="btn btn-secondary">
              Cancel
            </Link>
            <button
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">Delete Project</h3>
            <p className="modal-message">
              Are you sure you want to delete this project? This action cannot
              be undone and will permanently remove all tasks and data.
            </p>
            <div className="modal-actions">
              <button
                className="btn btn-secondary"
                onClick={() => setDeleteConfirm(false)}
              >
                Cancel
              </button>
              <button className="btn btn-danger" onClick={handleDelete}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
