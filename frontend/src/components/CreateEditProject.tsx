import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import type { ProjectWithDetails, ProjectCreate, ProjectUpdate, UserSummary, ProjectStatus } from '../types';
import { getProject, createProject, updateProject, deleteProject, getAvailableMembers, getUsers } from '../api-client';

const STATUS_OPTIONS: { value: ProjectStatus; label: string }[] = [
  { value: 'on_track', label: 'On track' },
  { value: 'at_risk', label: 'At risk' },
  { value: 'planning', label: 'Planning' },
  { value: 'overdue', label: 'Overdue' },
];

const STATUS_CLASSES: Record<string, string> = {
  on_track: 'status-on-track',
  at_risk: 'status-at-risk',
  planning: 'status-planning',
  overdue: 'status-overdue',
};

function formatDateForInput(dateStr: string | null): string {
  if (!dateStr) return '';
  return dateStr.split('T')[0];
}

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

function ConfirmModal({ isOpen, title, message, onConfirm, onCancel }: ConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3 className="modal-title">{title}</h3>
        <p className="modal-text">{message}</p>
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={onCancel}>Cancel</button>
          <button className="btn btn-danger" onClick={onConfirm}>Delete</button>
        </div>
      </div>
    </div>
  );
}

export default function CreateEditProject() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('planning');
  const [dueDate, setDueDate] = useState('');
  const [members, setMembers] = useState<UserSummary[]>([]);
  const [taskSummary, setTaskSummary] = useState({ completed: 0, in_progress: 0, overdue: 0, total: 0 });

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<{ name?: string }>({});
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [showMemberSearch, setShowMemberSearch] = useState(false);
  const [memberSearch, setMemberSearch] = useState('');
  const [availableMembers, setAvailableMembers] = useState<UserSummary[]>([]);
  const [deleteModal, setDeleteModal] = useState(false);
  const [project, setProject] = useState<ProjectWithDetails | null>(null);

  const memberSearchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isEdit && id) {
      loadProject(id);
    } else {
      loadAllUsers();
    }
  }, [id, isEdit]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (memberSearchRef.current && !memberSearchRef.current.contains(event.target as Node)) {
        setShowMemberSearch(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (showMemberSearch) {
      loadAvailableMembers();
    }
  }, [showMemberSearch, memberSearch]);

  async function loadProject(projectId: string) {
    try {
      const data = await getProject(projectId);
      setProject(data);
      setName(data.name);
      setDescription(data.description || '');
      setStatus(data.status);
      setDueDate(formatDateForInput(data.due_date));
      setMembers(data.members);
      setTaskSummary(data.task_summary);
    } catch (error) {
      console.error('Failed to load project:', error);
      navigate('/projects');
    } finally {
      setLoading(false);
    }
  }

  async function loadAllUsers() {
    try {
      const users = await getUsers(undefined, undefined, 'active');
      setAvailableMembers(users.map(u => ({
        id: u.id,
        full_name: u.full_name,
        email: u.email,
        avatar_color: u.avatar_color,
        initials: u.initials,
      })));
    } catch (error) {
      console.error('Failed to load users:', error);
    }
  }

  async function loadAvailableMembers() {
    try {
      if (isEdit && id) {
        const data = await getAvailableMembers(id, memberSearch || undefined);
        setAvailableMembers(data);
      } else {
        const users = await getUsers(memberSearch || undefined, undefined, 'active');
        const memberIds = new Set(members.map(m => m.id));
        setAvailableMembers(users
          .filter(u => !memberIds.has(u.id))
          .map(u => ({
            id: u.id,
            full_name: u.full_name,
            email: u.email,
            avatar_color: u.avatar_color,
            initials: u.initials,
          })));
      }
    } catch (error) {
      console.error('Failed to load available members:', error);
    }
  }

  function validate(): boolean {
    const newErrors: { name?: string } = {};
    if (!name.trim()) {
      newErrors.name = 'Project name is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      const data: ProjectCreate | ProjectUpdate = {
        name: name.trim(),
        description: description.trim() || null,
        status,
        due_date: dueDate || null,
        member_ids: members.map(m => m.id),
      };

      if (isEdit && id) {
        await updateProject(id, data);
      } else {
        await createProject(data as ProjectCreate);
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

  function addMember(member: UserSummary) {
    setMembers([...members, member]);
    setShowMemberSearch(false);
    setMemberSearch('');
  }

  function removeMember(memberId: string) {
    setMembers(members.filter(m => m.id !== memberId));
  }

  if (loading) {
    return <div className="loading">Loading project...</div>;
  }

  const progress = taskSummary.total > 0
    ? Math.round((taskSummary.completed / taskSummary.total) * 100)
    : 0;

  return (
    <div className="form-page">
      <div className="form-header">
        <div className="breadcrumb">
          <Link to="/projects" className="breadcrumb-link">Projects</Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">
            {isEdit ? `Edit — ${project?.name || ''}` : 'Create'}
          </span>
        </div>
        <div className="form-header-tabs">
          {isEdit ? (
            <>
              <button className="form-tab active">Update</button>
              <button className="form-tab" onClick={() => navigate('/projects/new')}>Create</button>
            </>
          ) : (
            <>
              <button className="form-tab" onClick={() => navigate('/projects')}>Update</button>
              <button className="form-tab active">Create</button>
            </>
          )}
        </div>
      </div>

      <div className="form-container single-column">
        <form className="form-card" style={{ width: '800px' }} onSubmit={handleSubmit}>
          <div className="form-card-header">
            <h2 className="form-card-title">Project details</h2>
          </div>

          <div className="form-card-body">
            <div className="form-group">
              <label className="form-label">Project name *</label>
              <input
                type="text"
                className={`form-input ${errors.name ? 'error' : ''}`}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter project name"
              />
              {errors.name && <p className="form-error">{errors.name}</p>}
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-input form-textarea"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter project description"
              />
            </div>

            <div style={{ display: 'flex', gap: '20px' }}>
              <div className="form-group" style={{ flex: 1 }}>
                <label className="form-label">Status</label>
                <div className="form-select" onClick={() => setShowStatusDropdown(!showStatusDropdown)}>
                  <div className="form-select-trigger">
                    <div className="form-select-value">
                      <span className={`status-badge ${STATUS_CLASSES[status]}`}>
                        {STATUS_OPTIONS.find(s => s.value === status)?.label}
                      </span>
                    </div>
                    <span className="form-select-icon">▾</span>
                  </div>
                  {showStatusDropdown && (
                    <div className="form-select-dropdown">
                      {STATUS_OPTIONS.map((option) => (
                        <div
                          key={option.value}
                          className="form-select-option"
                          onClick={(e) => {
                            e.stopPropagation();
                            setStatus(option.value);
                            setShowStatusDropdown(false);
                          }}
                        >
                          <span className={`status-badge ${STATUS_CLASSES[option.value]}`}>
                            {option.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="form-group" style={{ flex: 1.7 }}>
                <label className="form-label">Due date</label>
                <input
                  type="date"
                  className="form-input"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Members</label>
              <div className="members-field" ref={memberSearchRef}>
                {members.map((member) => (
                  <div key={member.id} className="member-chip" onClick={() => removeMember(member.id)}>
                    <div
                      className="avatar avatar-lg"
                      style={{ backgroundColor: member.avatar_color || '#6366F1', cursor: 'pointer' }}
                      title={`${member.full_name} - Click to remove`}
                    >
                      {member.initials}
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  className="add-member-btn"
                  onClick={() => setShowMemberSearch(true)}
                >
                  <span className="add-member-icon">+</span>
                  <span className="add-member-text">Add member…</span>
                </button>
                {showMemberSearch && (
                  <div className="member-search-dropdown">
                    <input
                      type="text"
                      className="member-search-input"
                      placeholder="Search users..."
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                      autoFocus
                    />
                    {availableMembers.map((member) => (
                      <div
                        key={member.id}
                        className="member-option"
                        onClick={() => addMember(member)}
                      >
                        <div
                          className="avatar"
                          style={{ backgroundColor: member.avatar_color || '#6366F1' }}
                        >
                          {member.initials}
                        </div>
                        <div>
                          <div className="member-option-name">{member.full_name}</div>
                          <div className="member-option-email">{member.email}</div>
                        </div>
                      </div>
                    ))}
                    {availableMembers.length === 0 && (
                      <div style={{ padding: '12px', color: '#9CA3AF', textAlign: 'center' }}>
                        No users available
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {isEdit && (
              <div className="task-summary">
                <div className="task-summary-label">Task summary</div>
                <div className="task-summary-stats">
                  <span className="task-stat">{taskSummary.completed} completed</span>
                  <span className="task-stat">{taskSummary.in_progress} in progress</span>
                  <span className="task-stat overdue">{taskSummary.overdue} overdue</span>
                </div>
                <div className="task-summary-bar">
                  <div
                    className="task-summary-fill"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            {isEdit && (
              <div className="danger-zone" style={{ marginTop: '20px' }}>
                <div className="danger-zone-content">
                  <span className="danger-zone-title">Danger zone</span>
                  <span className="danger-zone-text">
                    Deleting this project will permanently remove all tasks and data.
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => setDeleteModal(true)}
                >
                  Delete
                </button>
              </div>
            )}
          </div>

          <div className="form-card-footer">
            <button
              type="button"
              className="btn btn-secondary btn-lg"
              onClick={() => navigate('/projects')}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={saving}
            >
              {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create'}
            </button>
          </div>
        </form>
      </div>

      <ConfirmModal
        isOpen={deleteModal}
        title="Delete project?"
        message={`Are you sure you want to delete "${project?.name}"? This will permanently remove all tasks and data.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteModal(false)}
      />
    </div>
  );
}
