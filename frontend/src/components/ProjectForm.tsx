/**
 * Project Create/Edit Form
 */
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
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
  UserWithProjects,
} from '../types';

const STATUS_OPTIONS: ProjectStatus[] = ['On track', 'At risk', 'Planning', 'Overdue'];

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

// Get initials from name
function getInitials(name: string): string {
  const parts = name.split(' ');
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

interface FormData {
  name: string;
  description: string;
  status: ProjectStatus;
  dueDate: string;
  memberIds: string[];
}

export function ProjectForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditing = Boolean(id);

  const [formData, setFormData] = useState<FormData>({
    name: '',
    description: '',
    status: 'Planning',
    dueDate: '',
    memberIds: [],
  });

  const [project, setProject] = useState<ProjectWithDetails | null>(null);
  const [users, setUsers] = useState<UserWithProjects[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showMemberDropdown, setShowMemberDropdown] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const fetchData = async () => {
      try {
        const usersData = await getUsers();
        setUsers(usersData.filter(u => u.status === 'Active'));

        if (id) {
          const projectData = await getProject(id);
          setProject(projectData);
          setFormData({
            name: projectData.name,
            description: projectData.description || '',
            status: projectData.status,
            dueDate: projectData.dueDate || '',
            memberIds: projectData.members.map(m => m.id),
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
    if (!formData.name.trim()) {
      newErrors.name = 'Project name is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    setSaving(true);
    try {
      if (isEditing && id) {
        const updateData: ProjectUpdate = {
          name: formData.name,
          description: formData.description || null,
          status: formData.status,
          dueDate: formData.dueDate || null,
          memberIds: formData.memberIds,
        };
        await updateProject(id, updateData);
      } else {
        const createData: ProjectCreate = {
          name: formData.name,
          description: formData.description || null,
          status: formData.status,
          dueDate: formData.dueDate || null,
          memberIds: formData.memberIds,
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
    if (window.confirm('Deleting this project will permanently remove all tasks and data. Are you sure?')) {
      try {
        await deleteProject(id);
        navigate('/');
      } catch (error) {
        console.error('Failed to delete project:', error);
      }
    }
  };

  const handleAddMember = (userId: string) => {
    if (!formData.memberIds.includes(userId)) {
      setFormData({ ...formData, memberIds: [...formData.memberIds, userId] });
    }
    setShowMemberDropdown(false);
  };

  const handleRemoveMember = (userId: string) => {
    setFormData({ ...formData, memberIds: formData.memberIds.filter(id => id !== userId) });
  };

  const selectedMembers = users.filter(u => formData.memberIds.includes(u.id));
  const availableMembers = users.filter(u => !formData.memberIds.includes(u.id));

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
          <Link to="/" className="breadcrumb-link">Projects</Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">
            {isEditing ? `Edit — ${project?.name}` : 'Create project'}
          </span>
        </div>
        <div className="breadcrumb-tabs">
          <button className={`breadcrumb-tab ${isEditing ? '' : 'active'}`} disabled>
            {isEditing ? 'Update' : 'Create'}
          </button>
        </div>
      </header>

      <div className="form-content">
        <div className="form-panel form-panel-single">
          <div className="form-panel-header">
            <h2 className="form-panel-title">Project details</h2>
          </div>

          <div className="form-panel-body">
            <div className="form-group">
              <label className="form-label">Project name *</label>
              <input
                type="text"
                className={`form-input ${errors.name ? 'error' : ''}`}
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Enter project name"
              />
              {errors.name && <span className="text-danger" style={{ fontSize: '12px' }}>{errors.name}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-input form-textarea"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Enter project description"
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Status</label>
                <div className="status-select-wrapper">
                  <span className={`status-badge ${getStatusClass(formData.status)}`}>
                    {formData.status}
                  </span>
                  <select
                    className="form-input form-select"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as ProjectStatus })}
                    style={{ paddingLeft: '90px' }}
                  >
                    {STATUS_OPTIONS.map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Due date</label>
                <input
                  type="date"
                  className="form-input"
                  value={formData.dueDate}
                  onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Members</label>
              <div className="members-field" style={{ position: 'relative' }}>
                {selectedMembers.map((member) => (
                  <div
                    key={member.id}
                    className="avatar avatar-sm"
                    style={{ backgroundColor: member.avatarColor, cursor: 'pointer' }}
                    onClick={() => handleRemoveMember(member.id)}
                    title={`${member.fullName} - Click to remove`}
                  >
                    {getInitials(member.fullName)}
                  </div>
                ))}
                <button
                  type="button"
                  className="add-member-btn"
                  onClick={() => setShowMemberDropdown(!showMemberDropdown)}
                >
                  +
                </button>
                <span className="add-member-text" onClick={() => setShowMemberDropdown(!showMemberDropdown)}>
                  Add member…
                </span>

                {showMemberDropdown && availableMembers.length > 0 && (
                  <div className="member-dropdown">
                    {availableMembers.map((member) => (
                      <div
                        key={member.id}
                        className="member-dropdown-item"
                        onClick={() => handleAddMember(member.id)}
                      >
                        <div
                          className="avatar avatar-xs"
                          style={{ backgroundColor: member.avatarColor }}
                        >
                          {getInitials(member.fullName)}
                        </div>
                        <span>{member.fullName}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {isEditing && project && (
              <div className="task-summary">
                <div className="task-summary-label">Task summary</div>
                <div className="task-summary-stats">
                  <span className="task-summary-stat">{project.taskSummary.completed} completed</span>
                  <span className="task-summary-stat">{project.taskSummary.inProgress} in progress</span>
                  <span className="task-summary-stat overdue">{project.taskSummary.overdue} overdue</span>
                </div>
                <div className="task-summary-bar">
                  <div
                    className="task-summary-bar-fill"
                    style={{ width: `${project.progressPercent}%` }}
                  />
                </div>
              </div>
            )}

            {isEditing && (
              <div className="danger-zone" style={{ marginTop: '24px' }}>
                <div className="danger-zone-content">
                  <span className="danger-zone-title">Danger zone</span>
                  <span className="danger-zone-description">
                    Deleting this project will permanently remove all tasks and data.
                  </span>
                </div>
                <button className="btn btn-danger btn-sm" onClick={handleDelete}>
                  Delete
                </button>
              </div>
            )}
          </div>

          <div className="form-panel-footer">
            <button className="btn btn-secondary btn-lg" onClick={() => navigate('/')}>
              Cancel
            </button>
            <button className="btn btn-primary btn-lg" onClick={handleSubmit} disabled={saving}>
              {saving ? 'Saving...' : (isEditing ? 'Save changes' : 'Create')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
