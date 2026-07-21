import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { UserCreate, UserUpdate, UserRole, UserStatus, ProjectWithDetails } from '../types';
import { getUser, createUser, updateUser, deleteUser, getProjects, assignUserProjects } from '../api-client';

const AVATAR_COLORS = [
  '#818CF8',
  '#F472B6',
  '#34D399',
  '#FBBF24',
  '#60A5FA',
  '#F87171'
];

function getStatusLabel(status: string): string {
  switch (status) {
    case 'on_track': return 'On track';
    case 'at_risk': return 'At risk';
    case 'planning': return 'Planning';
    case 'overdue': return 'Overdue';
    default: return status;
  }
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

interface FormState {
  full_name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  avatar_color: string;
}

export default function UserForm() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);

  const [form, setForm] = useState<FormState>({
    full_name: '',
    email: '',
    role: 'member',
    status: 'active',
    avatar_color: AVATAR_COLORS[0]
  });

  const [allProjects, setAllProjects] = useState<ProjectWithDetails[]>([]);
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [id]);

  async function loadData() {
    try {
      const projectsData = await getProjects();
      setAllProjects(projectsData);

      if (isEdit && id) {
        const userData = await getUser(id);
        setForm({
          full_name: userData.full_name,
          email: userData.email,
          role: userData.role,
          status: userData.status,
          avatar_color: userData.avatar_color
        });
        setSelectedProjectIds(userData.assigned_projects.map(p => p.id));
      }
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  }

  function handleChange(field: keyof FormState, value: string) {
    setForm(prev => ({ ...prev, [field]: value }));
    setError(null);
  }

  function toggleProject(projectId: string) {
    setSelectedProjectIds(prev => 
      prev.includes(projectId) 
        ? prev.filter(id => id !== projectId)
        : [...prev, projectId]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.full_name.trim()) {
      setError('Full name is required');
      return;
    }
    if (!form.email.trim()) {
      setError('Email is required');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      if (isEdit && id) {
        const data: UserUpdate = {
          full_name: form.full_name,
          email: form.email,
          role: form.role,
          status: form.status,
          avatar_color: form.avatar_color
        };
        await updateUser(id, data);
        await assignUserProjects(id, selectedProjectIds);
      } else {
        const data: UserCreate = {
          full_name: form.full_name,
          email: form.email,
          role: form.role,
          status: form.status,
          avatar_color: form.avatar_color
        };
        const newUser = await createUser(data);
        if (selectedProjectIds.length > 0) {
          await assignUserProjects(newUser.id, selectedProjectIds);
        }
      }
      navigate('/users');
    } catch (err) {
      console.error('Failed to save user:', err);
      setError(err instanceof Error ? err.message : 'Failed to save user');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!id) return;
    try {
      await deleteUser(id);
      navigate('/users');
    } catch (err) {
      console.error('Failed to delete user:', err);
      setError(err instanceof Error ? err.message : 'Failed to delete user');
    }
  }

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  const selectedProjects = allProjects.filter(p => selectedProjectIds.includes(p.id));
  const totalTasks = selectedProjects.reduce((sum, p) => sum + p.total_tasks, 0);

  return (
    <div className="form-page">
      {/* Header */}
      <div className="form-header">
        <nav className="breadcrumb">
          <Link to="/users" className="breadcrumb-link">Users</Link>
          <span className="breadcrumb-separator"> / </span>
          <span className="breadcrumb-current">
            {isEdit ? 'Edit user' : 'Add user'}
          </span>
        </nav>
        <div className="form-tabs">
          {isEdit ? (
            <>
              <div className="form-tab">Add</div>
              <div className="form-tab active">Edit</div>
            </>
          ) : (
            <>
              <div className="form-tab active">Add</div>
              <div className="form-tab">Edit</div>
            </>
          )}
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit}>
        <div className="form-container">
          {/* Left Column - User Details */}
          <div className="form-main">
            <div className="form-card">
              <div className="form-card-header">
                <h2 className="form-card-title">User details</h2>
              </div>
              <div className="form-card-body">
                {error && (
                  <div style={{ 
                    padding: '12px', 
                    background: '#FEE2E2', 
                    color: '#991B1B', 
                    borderRadius: '4px', 
                    marginBottom: '16px',
                    fontSize: '13px'
                  }}>
                    {error}
                  </div>
                )}

                {/* Full Name */}
                <div className="form-group">
                  <label className="form-label">Full name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.full_name}
                    onChange={(e) => handleChange('full_name', e.target.value)}
                    placeholder="Enter full name"
                  />
                </div>

                {/* Email */}
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={form.email}
                    onChange={(e) => handleChange('email', e.target.value)}
                    placeholder="Enter email address"
                  />
                </div>

                {/* Role */}
                <div className="form-group">
                  <label className="form-label">Role</label>
                  <div className="role-toggle">
                    <div 
                      className={`role-option ${form.role === 'admin' ? 'active' : ''}`}
                      onClick={() => handleChange('role', 'admin')}
                    >
                      Admin
                    </div>
                    <div 
                      className={`role-option ${form.role === 'member' ? 'active' : ''}`}
                      onClick={() => handleChange('role', 'member')}
                    >
                      Member
                    </div>
                  </div>
                </div>

                {/* Status */}
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={form.status}
                    onChange={(e) => handleChange('status', e.target.value as UserStatus)}
                  >
                    <option value="active">Active</option>
                    <option value="pending">Pending</option>
                  </select>
                </div>

                {/* Avatar Color */}
                <div className="form-group">
                  <label className="form-label">Avatar color</label>
                  <div className="color-picker">
                    {AVATAR_COLORS.map(color => (
                      <div
                        key={color}
                        className={`color-option ${form.avatar_color === color ? 'selected' : ''}`}
                        style={{ background: color }}
                        onClick={() => handleChange('avatar_color', color)}
                      />
                    ))}
                  </div>
                </div>

                {/* Remove User (Edit only) */}
                {isEdit && (
                  <div style={{ marginTop: '24px' }}>
                    <div className="danger-zone">
                      <div className="danger-zone-content">
                        <h4>Remove user</h4>
                        <p>This will revoke access and unassign all projects.</p>
                      </div>
                      <button 
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => setDeleteModal(true)}
                      >
                        Remove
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
                  onClick={() => navigate('/users')}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={saving}
                >
                  {saving ? 'Saving...' : 'Save user'}
                </button>
              </div>
            </div>
          </div>

          {/* Right Column - Assign Projects */}
          <div className="form-sidebar">
            <div className="form-card">
              <div className="form-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 className="form-card-title">Assign projects</h2>
                <span className="form-card-subtitle">{selectedProjectIds.length} of {allProjects.length} assigned</span>
              </div>
              <div className="form-card-body" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                {allProjects.map(project => {
                  const isSelected = selectedProjectIds.includes(project.id);
                  return (
                    <div
                      key={project.id}
                      className={`project-item ${isSelected ? 'selected' : ''}`}
                      onClick={() => toggleProject(project.id)}
                    >
                      <div 
                        className="project-item-toggle"
                        style={{
                          width: '44px',
                          height: '24px',
                          borderRadius: '12px',
                          background: isSelected ? '#6366F1' : '#E5E7EB',
                          display: 'flex',
                          alignItems: 'center',
                          padding: '2px',
                          marginRight: '12px'
                        }}
                      >
                        <div style={{
                          width: '20px',
                          height: '20px',
                          borderRadius: '50%',
                          background: 'white',
                          transform: isSelected ? 'translateX(20px)' : 'translateX(0)',
                          transition: 'transform 0.15s ease'
                        }} />
                      </div>
                      <div className="project-item-info">
                        <span className="project-item-name">{project.name}</span>
                        <span className={`status-badge ${project.status}`} style={{ marginLeft: '16px' }}>
                          {getStatusLabel(project.status)}
                        </span>
                        <span className="project-item-meta" style={{ marginLeft: '16px' }}>
                          {formatDate(project.due_date)}
                        </span>
                        <span className="project-item-meta" style={{ marginLeft: '16px' }}>
                          {project.completed_tasks}/{project.total_tasks} tasks
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Summary */}
              <div style={{ padding: '16px 24px', borderTop: '1px solid #E5E7EB' }}>
                <div className="summary-box">
                  <div className="summary-info">
                    <h5>Assigned to</h5>
                    <p>
                      {selectedProjects.length === 0 
                        ? 'No projects assigned'
                        : selectedProjects.map(p => p.name).join(', ')
                      }
                    </p>
                  </div>
                  <div className="summary-stat">
                    <div className="summary-stat-label">Total tasks assigned</div>
                    <div className="summary-stat-value">{totalTasks}</div>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="form-card-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => navigate('/users')}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={saving}
                >
                  Save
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
            <h3 className="modal-title">Remove User</h3>
            <p className="modal-message">
              Are you sure you want to remove this user? This will revoke their access and unassign them from all projects.
            </p>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setDeleteModal(false)}>
                Cancel
              </button>
              <button className="btn btn-danger" onClick={handleDelete}>
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
