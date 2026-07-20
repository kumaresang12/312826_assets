import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import type { ProjectCreateInput, UserListItem, ProjectStatus } from '../types';
import { createProject, listUsers } from '../api-client';

const STATUS_OPTIONS: { value: ProjectStatus; label: string }[] = [
  { value: 'planning', label: 'Planning' },
  { value: 'on_track', label: 'On track' },
  { value: 'at_risk', label: 'At risk' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'completed', label: 'Completed' },
];

export function ProjectCreatePage() {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<ProjectCreateInput>({
    name: '',
    description: '',
    status: 'planning',
    due_date: null,
    member_ids: [],
  });
  const [selectedMembers, setSelectedMembers] = useState<UserListItem[]>([]);
  const [allUsers, setAllUsers] = useState<UserListItem[]>([]);
  const [showMemberPicker, setShowMemberPicker] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadUsers() {
      try {
        const usersData = await listUsers({ page_size: 100 });
        setAllUsers(usersData.items);
      } catch (err) {
        console.error('Failed to load users:', err);
      }
    }
    loadUsers();
  }, []);

  const handleInputChange = (field: keyof ProjectCreateInput, value: string | null) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleAddMember = (user: UserListItem) => {
    setSelectedMembers(prev => [...prev, user]);
    setFormData(prev => ({
      ...prev,
      member_ids: [...(prev.member_ids || []), user.id],
    }));
    setShowMemberPicker(false);
  };

  const handleRemoveMember = (userId: string) => {
    setSelectedMembers(prev => prev.filter(m => m.id !== userId));
    setFormData(prev => ({
      ...prev,
      member_ids: (prev.member_ids || []).filter(id => id !== userId),
    }));
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      setError('Project name is required');
      return;
    }
    try {
      setSaving(true);
      setError(null);
      await createProject(formData);
      navigate('/projects');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create project');
      setSaving(false);
    }
  };

  const handleCancel = () => {
    navigate('/projects');
  };

  const availableUsers = allUsers.filter(
    user => !selectedMembers.some(m => m.id === user.id) && user.status === 'active'
  );

  return (
    <div className="page-content">
      <div className="edit-page-header">
        <div className="breadcrumb">
          <Link to="/projects" className="breadcrumb-link">Projects</Link>
          <span className="breadcrumb-separator"> / </span>
          <span className="breadcrumb-current">Create new project</span>
        </div>
      </div>

      <div className="edit-form-wrapper">
        <div className="edit-form-container">
          <div className="edit-form-header">
            <h2 className="edit-form-title">Project details</h2>
            <div className="edit-form-tabs">
              <div className="edit-tab">Update</div>
              <div className="edit-tab active">Create</div>
            </div>
          </div>

          <div className="edit-form-body">
            {error && <div className="error-message">{error}</div>}

            <div className="form-group">
              <label className="form-label">Project name *</label>
              <input
                type="text"
                className="form-input"
                value={formData.name}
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
                    value={formData.due_date || ''}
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
                  {selectedMembers.map(member => (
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
                            onClick={() => handleAddMember(user)}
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
              disabled={saving || !formData.name.trim()}
              type="button"
            >
              {saving ? 'Creating...' : 'Create project'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
