import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import type { ProjectCreate, ProjectUpdate, MemberSummary, TaskSummary, UserWithDetails } from '../types';
import { getProject, createProject, updateProject, deleteProject, getProjectTaskSummary, listUsers } from '../api-client';

function getInitials(name: string): string {
  const parts = name.trim().split(' ');
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return parts[0]?.substring(0, 2).toUpperCase() || '??';
}

export default function ProjectForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'planning' | 'on_track' | 'at_risk' | 'overdue'>('planning');
  const [dueDate, setDueDate] = useState('');
  const [members, setMembers] = useState<MemberSummary[]>([]);
  const [taskSummary, setTaskSummary] = useState<TaskSummary | null>(null);
  const [allUsers, setAllUsers] = useState<UserWithDetails[]>([]);
  const [showMemberDropdown, setShowMemberDropdown] = useState(false);
  const [memberSearch, setMemberSearch] = useState('');

  useEffect(() => {
    async function loadData() {
      try {
        // Load all users for member selection
        const usersRes = await listUsers({ page_size: 100 });
        setAllUsers(usersRes.items.filter(u => u.status === 'active'));

        if (id) {
          const project = await getProject(id);
          setName(project.name);
          setDescription(project.description || '');
          setStatus(project.status);
          setDueDate(project.due_date || '');
          setMembers(project.members);

          const summary = await getProjectTaskSummary(id);
          setTaskSummary(summary);
        }
      } catch (err) {
        console.error('Failed to load data:', err);
        alert('Failed to load data');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [id]);

  const handleSave = async () => {
    if (!name.trim()) {
      alert('Project name is required');
      return;
    }

    setSaving(true);
    try {
      const data = {
        name: name.trim(),
        description: description.trim() || undefined,
        status,
        due_date: dueDate || null,
        member_ids: members.map(m => m.id),
      };

      if (isEdit && id) {
        await updateProject(id, data as ProjectUpdate);
      } else {
        await createProject(data as ProjectCreate);
      }
      navigate('/projects');
    } catch (err) {
      console.error('Failed to save project:', err);
      alert('Failed to save project');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    if (!confirm('Are you sure you want to delete this project? This action cannot be undone.')) {
      return;
    }
    try {
      await deleteProject(id);
      navigate('/projects');
    } catch (err) {
      console.error('Failed to delete project:', err);
      alert('Failed to delete project');
    }
  };

  const addMember = (user: UserWithDetails) => {
    if (!members.find(m => m.id === user.id)) {
      setMembers([...members, {
        id: user.id,
        full_name: user.full_name,
        initials: getInitials(user.full_name),
        avatar_color: user.avatar_color,
      }]);
    }
    setShowMemberDropdown(false);
    setMemberSearch('');
  };

  const availableUsers = allUsers.filter(
    u => !members.find(m => m.id === u.id) && 
    (memberSearch ? u.full_name.toLowerCase().includes(memberSearch.toLowerCase()) || u.email.toLowerCase().includes(memberSearch.toLowerCase()) : true)
  );

  if (loading) {
    return (
      <div className="form-page">
        <div className="card" style={{ padding: 40, textAlign: 'center' }}>Loading...</div>
      </div>
    );
  }

  return (
    <div className="form-page" style={{ justifyContent: 'center' }}>
      <div className="form-main" style={{ maxWidth: 800 }}>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 className="card-title" style={{ margin: 0 }}>Project details</h2>
            <div className="tab-buttons">
              <button className={`tab-btn ${isEdit ? 'active' : ''}`}>Update</button>
              <button className={`tab-btn ${!isEdit ? 'active' : ''}`}>Create</button>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">
              Project name <span className="required">*</span>
            </label>
            <input
              type="text"
              className="form-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter project name"
              maxLength={100}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="form-textarea"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter project description"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="form-select"
                value={status}
                onChange={(e) => setStatus(e.target.value as typeof status)}
              >
                <option value="planning">Planning</option>
                <option value="on_track">On track</option>
                <option value="at_risk">At risk</option>
                <option value="overdue">Overdue</option>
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

          <div className="members-section">
            <label className="members-label">Members</label>
            <div style={{ border: '1px solid var(--color-gray-200)', borderRadius: 'var(--radius-md)', padding: 10, position: 'relative' }}>
              <div className="members-list">
                {members.map((member) => (
                  <div key={member.id} className="member-chip">
                    <div
                      className="avatar avatar-lg"
                      style={{ backgroundColor: member.avatar_color }}
                      title={member.full_name}
                    >
                      {member.initials}
                    </div>
                  </div>
                ))}
                <button
                  className="add-member-btn"
                  onClick={() => setShowMemberDropdown(!showMemberDropdown)}
                  title="Add member"
                >
                  +
                </button>
                {!showMemberDropdown && members.length === 0 && (
                  <span style={{ color: 'var(--color-gray-400)', fontSize: 'var(--font-size-lg)' }}>
                    Add member…
                  </span>
                )}
                {showMemberDropdown && (
                  <div className="member-input-container">
                    <input
                      type="text"
                      className="member-input"
                      placeholder="Search..."
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                      autoFocus
                    />
                  </div>
                )}
              </div>
              {showMemberDropdown && (
                <div className="member-dropdown">
                  {availableUsers.length === 0 ? (
                    <div className="member-dropdown-item" style={{ color: 'var(--color-gray-400)' }}>
                      No users available
                    </div>
                  ) : (
                    availableUsers.slice(0, 10).map((user) => (
                      <div
                        key={user.id}
                        className="member-dropdown-item"
                        onClick={() => addMember(user)}
                      >
                        <div
                          className="avatar"
                          style={{ backgroundColor: user.avatar_color }}
                        >
                          {getInitials(user.full_name)}
                        </div>
                        <span>{user.full_name}</span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          {isEdit && taskSummary && (
            <div className="task-summary">
              <div className="task-summary-title">Task summary</div>
              <div className="task-summary-items">
                <span className="task-summary-item completed">{taskSummary.completed} completed</span>
                <span className="task-summary-item in-progress">{taskSummary.in_progress} in progress</span>
                <span className="task-summary-item overdue">{taskSummary.overdue} overdue</span>
              </div>
              <div style={{ marginTop: 8 }}>
                <div className="progress-bar" style={{ width: '100%' }}>
                  <div
                    className="progress-fill"
                    style={{
                      width: taskSummary.total > 0 ? `${(taskSummary.completed / taskSummary.total) * 100}%` : '0%',
                      backgroundColor: 'var(--color-primary)'
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {isEdit && (
            <div className="danger-zone">
              <div className="danger-zone-title">Danger zone</div>
              <div className="danger-zone-text">
                Deleting this project will permanently remove all tasks and data.
              </div>
              <button className="btn btn-danger" onClick={handleDelete}>
                Delete
              </button>
            </div>
          )}

          <div className="form-actions">
            <Link to="/projects" className="btn btn-secondary">
              Cancel
            </Link>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create project'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
