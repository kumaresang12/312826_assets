import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { getProject, getUsers, createProject, updateProject, deleteProject } from '../api-client';
import type { ProjectCreate, ProjectUpdate, ProjectStatus, UserListItem } from '../types';

interface ConfirmDialogProps {
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

function ConfirmDialog({ title, message, onConfirm, onCancel }: ConfirmDialogProps) {
  return (
    <div className="dialog-overlay" onClick={onCancel}>
      <div className="dialog" onClick={e => e.stopPropagation()}>
        <h2 className="dialog-title">{title}</h2>
        <p className="dialog-message">{message}</p>
        <div className="dialog-actions">
          <button className="btn btn-secondary btn-md" onClick={onCancel}>
            Cancel
          </button>
          <button className="btn btn-danger btn-md" onClick={onConfirm}>
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

interface MemberSelectorProps {
  selectedIds: string[];
  users: UserListItem[];
  onToggle: (userId: string) => void;
}

function MemberSelector({ selectedIds, users, onToggle }: MemberSelectorProps) {
  const [showDropdown, setShowDropdown] = useState(false);
  const selectedUsers = users.filter(u => selectedIds.includes(u.id) && u.status === 'active');
  const availableUsers = users.filter(u => u.status === 'active');

  return (
    <div className="members-input" onClick={() => setShowDropdown(!showDropdown)}>
      {selectedUsers.map(user => (
        <div 
          key={user.id}
          className="avatar avatar-sm"
          style={{ backgroundColor: user.avatar_color }}
          title={user.full_name}
        >
          {user.initials}
        </div>
      ))}
      <button 
        type="button" 
        className="add-member-btn"
        onClick={(e) => {
          e.stopPropagation();
          setShowDropdown(!showDropdown);
        }}
      >
        +
      </button>
      <span className="members-input-placeholder">Add member…</span>
      
      {showDropdown && (
        <div 
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            backgroundColor: 'white',
            border: '1px solid #E5E7EB',
            borderRadius: '6px',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
            zIndex: 100,
            maxHeight: '200px',
            overflowY: 'auto'
          }}
          onClick={e => e.stopPropagation()}
        >
          {availableUsers.map(user => (
            <div
              key={user.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 12px',
                cursor: 'pointer',
                backgroundColor: selectedIds.includes(user.id) ? '#EEF2FF' : 'transparent'
              }}
              onClick={() => onToggle(user.id)}
            >
              <div 
                className="avatar avatar-sm"
                style={{ backgroundColor: user.avatar_color }}
              >
                {user.initials}
              </div>
              <span>{user.full_name}</span>
              {selectedIds.includes(user.id) && (
                <span style={{ marginLeft: 'auto', color: '#6366F1' }}>✓</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function getStatusLabel(status: ProjectStatus): string {
  switch (status) {
    case 'on_track': return 'On track';
    case 'at_risk': return 'At risk';
    case 'overdue': return 'Overdue';
    case 'planning': return 'Planning';
    default: return status;
  }
}

export default function ProjectForm() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [users, setUsers] = useState<UserListItem[]>([]);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('planning');
  const [dueDate, setDueDate] = useState('');
  const [memberIds, setMemberIds] = useState<string[]>([]);
  
  // Task stats (only for edit mode)
  const [taskStats, setTaskStats] = useState({ completed: 0, in_progress: 0, overdue: 0, total: 0 });
  const [progress, setProgress] = useState(0);

  const loadData = useCallback(async () => {
    try {
      const usersResponse = await getUsers();
      setUsers(usersResponse.data);

      if (id) {
        const project = await getProject(id);
        setName(project.name);
        setDescription(project.description || '');
        setStatus(project.status);
        setDueDate(project.due_date);
        setMemberIds(project.members.map(m => m.id));
        setTaskStats(project.task_stats);
        setProgress(project.progress);
      }
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !dueDate) return;

    setSaving(true);
    try {
      if (isEdit && id) {
        const payload: ProjectUpdate = {
          name: name.trim(),
          description: description.trim() || null,
          status,
          due_date: dueDate,
          member_ids: memberIds
        };
        await updateProject(id, payload);
      } else {
        const payload: ProjectCreate = {
          name: name.trim(),
          description: description.trim() || null,
          status,
          due_date: dueDate,
          member_ids: memberIds
        };
        await createProject(payload);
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
    setMemberIds(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  if (loading) {
    return (
      <div className="form-page">
        <div className="loading">
          <div className="loading-spinner" />
        </div>
      </div>
    );
  }

  return (
    <div className="form-page">
      <div className="form-header">
        <div className="breadcrumb">
          <Link to="/" className="breadcrumb-link">Projects</Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">
            {isEdit ? `Edit — ${name}` : 'Create'}
          </span>
        </div>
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

      <form onSubmit={handleSubmit}>
        <div className="form-container" style={{ justifyContent: 'center' }}>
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
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter project name"
                  maxLength={100}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Enter project description"
                  rows={3}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                  >
                    <option value="planning">{getStatusLabel('planning')}</option>
                    <option value="on_track">{getStatusLabel('on_track')}</option>
                    <option value="at_risk">{getStatusLabel('at_risk')}</option>
                    {isEdit && <option value="overdue">{getStatusLabel('overdue')}</option>}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Due date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group" style={{ position: 'relative' }}>
                <label className="form-label">Members</label>
                <MemberSelector
                  selectedIds={memberIds}
                  users={users}
                  onToggle={toggleMember}
                />
              </div>

              {isEdit && (
                <div className="form-group">
                  <div className="task-summary">
                    <div className="task-summary-label">Task summary</div>
                    <div className="task-summary-stats">
                      <span className="task-summary-stat">{taskStats.completed} completed</span>
                      <span className="task-summary-stat">{taskStats.in_progress} in progress</span>
                      <span className="task-summary-stat overdue">{taskStats.overdue} overdue</span>
                    </div>
                    <div className="task-summary-bar">
                      <div 
                        className="task-summary-bar-fill" 
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {isEdit && (
                <div className="form-group">
                  <div className="danger-zone">
                    <div className="danger-zone-content">
                      <div className="danger-zone-title">Danger zone</div>
                      <div className="danger-zone-description">
                        Deleting this project will permanently remove all tasks and data.
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => setShowDeleteConfirm(true)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="form-card-footer">
              <button
                type="button"
                className="btn btn-secondary btn-md"
                onClick={() => navigate('/')}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-md"
                disabled={saving || !name.trim() || !dueDate}
              >
                {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      </form>

      {showDeleteConfirm && (
        <ConfirmDialog
          title="Delete Project"
          message={`Are you sure you want to delete "${name}"? This will permanently remove all tasks and data associated with this project.`}
          onConfirm={handleDelete}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      )}
    </div>
  );
}
