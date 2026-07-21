import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { ProjectWithDetails, ProjectCreate, ProjectUpdate, UserWithProjects, UserSummary, ProjectStatus } from '../types';
import { getProject, createProject, updateProject, deleteProject, getUsers } from '../api-client';

function getInitials(name: string): string {
  const parts = name.split(' ');
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

interface FormState {
  name: string;
  description: string;
  status: ProjectStatus;
  due_date: string;
  member_ids: string[];
}

export default function ProjectForm() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);

  const [form, setForm] = useState<FormState>({
    name: '',
    description: '',
    status: 'planning',
    due_date: '',
    member_ids: []
  });
  const [project, setProject] = useState<ProjectWithDetails | null>(null);
  const [allUsers, setAllUsers] = useState<UserWithProjects[]>([]);
  const [members, setMembers] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showMemberDropdown, setShowMemberDropdown] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);

  useEffect(() => {
    loadData();
  }, [id]);

  async function loadData() {
    try {
      const usersData = await getUsers();
      setAllUsers(usersData.filter(u => u.status === 'active'));

      if (isEdit && id) {
        const projectData = await getProject(id);
        setProject(projectData);
        setForm({
          name: projectData.name,
          description: projectData.description || '',
          status: projectData.status,
          due_date: projectData.due_date || '',
          member_ids: projectData.members.map(m => m.id)
        });
        setMembers(projectData.members);
      }
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  }

  function handleChange(field: keyof FormState, value: string | string[]) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  function addMember(user: UserWithProjects) {
    if (!form.member_ids.includes(user.id)) {
      setForm(prev => ({ ...prev, member_ids: [...prev.member_ids, user.id] }));
      setMembers(prev => [...prev, {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        avatar_color: user.avatar_color,
        initials: getInitials(user.full_name)
      }]);
    }
    setShowMemberDropdown(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      alert('Project name is required');
      return;
    }

    setSaving(true);
    try {
      if (isEdit && id) {
        const data: ProjectUpdate = {
          name: form.name,
          description: form.description || undefined,
          status: form.status,
          due_date: form.due_date || undefined,
          member_ids: form.member_ids
        };
        await updateProject(id, data);
      } else {
        const data: ProjectCreate = {
          name: form.name,
          description: form.description || undefined,
          status: form.status,
          due_date: form.due_date || undefined,
          member_ids: form.member_ids
        };
        await createProject(data);
      }
      navigate('/projects');
    } catch (error) {
      console.error('Failed to save project:', error);
      alert('Failed to save project');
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
      alert('Failed to delete project');
    }
  }

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  const availableUsers = allUsers.filter(u => !form.member_ids.includes(u.id));

  return (
    <div className="form-page">
      {/* Header */}
      <div className="form-header">
        <nav className="breadcrumb">
          <Link to="/projects" className="breadcrumb-link">Projects</Link>
          <span className="breadcrumb-separator"> / </span>
          <span className="breadcrumb-current">
            {isEdit ? `Edit — ${project?.name}` : 'Create project'}
          </span>
        </nav>
        <div className="form-tabs">
          {isEdit ? (
            <>
              <div className="form-tab active">Update</div>
              <div className="form-tab">Create</div>
            </>
          ) : (
            <>
              <div className="form-tab">Update</div>
              <div className="form-tab active">Create</div>
            </>
          )}
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit}>
        <div className="form-container">
          <div className="form-main">
            <div className="form-card">
              <div className="form-card-header">
                <h2 className="form-card-title">Project details</h2>
              </div>
              <div className="form-card-body">
                {/* Project Name */}
                <div className="form-group">
                  <label className="form-label">Project name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name}
                    onChange={(e) => handleChange('name', e.target.value)}
                    placeholder="Enter project name"
                  />
                </div>

                {/* Description */}
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-input"
                    value={form.description}
                    onChange={(e) => handleChange('description', e.target.value)}
                    placeholder="Enter project description"
                  />
                </div>

                {/* Status and Due Date */}
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={form.status}
                      onChange={(e) => handleChange('status', e.target.value as ProjectStatus)}
                    >
                      <option value="on_track">On track</option>
                      <option value="at_risk">At risk</option>
                      <option value="planning">Planning</option>
                      <option value="overdue">Overdue</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Due date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={form.due_date}
                      onChange={(e) => handleChange('due_date', e.target.value)}
                    />
                  </div>
                </div>

                {/* Members */}
                <div className="form-group">
                  <label className="form-label">Members</label>
                  <div className="members-input-container">
                    <div 
                      className="form-input" 
                      style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '6px', 
                        flexWrap: 'wrap',
                        cursor: 'pointer',
                        minHeight: '42px'
                      }}
                      onClick={() => setShowMemberDropdown(!showMemberDropdown)}
                    >
                      {members.map(member => (
                        <div
                          key={member.id}
                          className="member-badge"
                          style={{ background: member.avatar_color }}
                          title={member.full_name}
                        >
                          {member.initials}
                        </div>
                      ))}
                      <div className="add-member-btn">+</div>
                      <span className="add-member-text">Add member…</span>
                    </div>
                    {showMemberDropdown && availableUsers.length > 0 && (
                      <div className="member-dropdown">
                        {availableUsers.map(user => (
                          <div
                            key={user.id}
                            className="member-dropdown-item"
                            onClick={() => addMember(user)}
                          >
                            <div 
                              className="avatar avatar-sm"
                              style={{ background: user.avatar_color }}
                            >
                              {getInitials(user.full_name)}
                            </div>
                            <span>{user.full_name}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Task Summary (Edit only) */}
                {isEdit && project && (
                  <div className="task-summary">
                    <div className="task-summary-title">Task summary</div>
                    <div className="task-summary-stats">
                      <span className="task-summary-stat">{project.completed_tasks} completed</span>
                      <span className="task-summary-stat">{project.in_progress_tasks} in progress</span>
                      <span className="task-summary-stat overdue">{project.overdue_tasks} overdue</span>
                    </div>
                    <div className="task-progress-bar">
                      <div 
                        className="task-progress-fill" 
                        style={{ width: `${project.progress}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Danger Zone (Edit only) */}
                {isEdit && (
                  <div style={{ marginTop: '24px' }}>
                    <div className="danger-zone">
                      <div className="danger-zone-content">
                        <h4>Danger zone</h4>
                        <p>Deleting this project will permanently remove all tasks and data.</p>
                      </div>
                      <button 
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => setDeleteModal(true)}
                      >
                        Delete
                      </button>
                    </div>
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
                  disabled={saving}
                >
                  {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create project'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* Delete Modal */}
      {deleteModal && (
        <div className="modal-overlay" onClick={() => setDeleteModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">Delete Project</h3>
            <p className="modal-message">
              Are you sure you want to delete this project? This action cannot be undone and will permanently remove all tasks and data.
            </p>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setDeleteModal(false)}>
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
