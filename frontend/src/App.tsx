import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  listUsers,
  getUserStats,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  resendUserInvite,
  revokeUserInvite,
  listProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
} from './api-client';
import type {
  UserResponse,
  UserDetailResponse,
  UserStatsResponse,
  ProjectSummary,
  ProjectDetailResponse,
  MemberSummary,
  CreateProjectRequest,
  UpdateProjectRequest,
  CreateUserRequest,
  UpdateUserRequest,
  ProjectStatus,
  UserRole,
  UserStatus,
} from './types';
import './App.css';

const BASE = (import.meta as unknown as { env: { BASE_URL: string } }).env.BASE_URL.replace(/\/$/, '');

// Sidebar Component
function Sidebar() {
  const location = useLocation();

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <Link to="/" className="sidebar-logo">P</Link>
        <span className="sidebar-brand">Planify</span>
      </div>

      <div className="sidebar-section">
        <div className="sidebar-section-label">MENU</div>
        <nav className="sidebar-nav">
          <Link
            to="/projects"
            className={`sidebar-link ${location.pathname === '/projects' ? 'active' : ''}`}
          >
            <span className="sidebar-link-icon">◫</span>
            Projects
          </Link>
          <Link
            to="/users"
            className={`sidebar-link ${location.pathname === '/users' || location.pathname === '/' ? 'active' : ''}`}
          >
            <span className="sidebar-link-icon">👤</span>
            Users
          </Link>
        </nav>
      </div>

      <div className="sidebar-section">
        <div className="sidebar-section-label">WORKSPACE</div>
        <nav className="sidebar-nav">
          <Link
            to="/dashboard"
            className={`sidebar-link ${location.pathname === '/dashboard' ? 'active' : ''}`}
          >
            <span className="sidebar-link-icon">⊞</span>
            Dashboard
          </Link>
          <Link
            to="/settings"
            className={`sidebar-link ${location.pathname === '/settings' ? 'active' : ''}`}
          >
            <span className="sidebar-link-icon">⚙</span>
            Settings
          </Link>
        </nav>
      </div>

      <div className="sidebar-footer">
        <div className="sidebar-user-avatar" style={{ background: '#818CF8' }}>YO</div>
        <div className="sidebar-user-info">
          <div className="sidebar-user-name">You</div>
          <div className="sidebar-user-email">you@acme.com</div>
        </div>
        <button className="sidebar-menu-btn">⋮</button>
      </div>
    </aside>
  );
}

// Project colors for tags
const PROJECT_COLORS: Record<string, string> = {
  'Website Redesign': '#6366F1',
  'Brand Refresh': '#FBBF24',
  'Mobile App v2': '#F472B6',
  'Q3 Marketing': '#34D399',
  'Portal': '#A78BFA',
  'Portal Redesign': '#A78BFA',
  'Customer Portal': '#A78BFA',
  'API Integration v3': '#60A5FA',
  'Internal Tools': '#8B5CF6',
  'Data Analytics': '#F97316',
  'Security Audit': '#EF4444',
  'Security Audit 2026': '#EF4444',
  'Onboarding Revamp': '#10B981',
};

function getProjectColor(name: string): string {
  return PROJECT_COLORS[name] || '#6366F1';
}

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

// Users Page Component
function UsersPage() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [stats, setStats] = useState<UserStatsResponse | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [usersRes, statsRes] = await Promise.all([
        listUsers({ search: search || undefined }),
        getUserStats(),
      ]);
      setUsers(usersRes.items);
      setStats(statsRes);
    } catch (error) {
      console.error('Failed to fetch users:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [search]);

  const handleRemove = async (userItem: UserResponse) => {
    if (!window.confirm(`Remove ${userItem.full_name || userItem.email}? This will revoke access and unassign all projects.`)) {
      return;
    }
    try {
      await deleteUser(userItem.id);
      fetchData();
    } catch (error) {
      console.error('Failed to remove user:', error);
    }
  };

  const handleResend = async (userItem: UserResponse) => {
    try {
      await resendUserInvite(userItem.id);
      alert('Invitation resent successfully');
    } catch (error) {
      console.error('Failed to resend invite:', error);
    }
  };

  const handleRevoke = async (userItem: UserResponse) => {
    if (!window.confirm(`Revoke invitation for ${userItem.email}?`)) {
      return;
    }
    try {
      await revokeUserInvite(userItem.id);
      fetchData();
    } catch (error) {
      console.error('Failed to revoke invite:', error);
    }
  };

  const renderProjects = (userItem: UserResponse) => {
    if (userItem.status === 'pending' || userItem.assigned_projects.length === 0) {
      return <span className="no-projects">Not assigned</span>;
    }

    const maxVisible = 2;
    const visible = userItem.assigned_projects.slice(0, maxVisible);
    const overflow = userItem.assigned_projects.length - maxVisible;

    return (
      <>
        {visible.map((project) => (
          <span key={project.id} className="project-tag">
            <span
              className="project-tag-dot"
              style={{ background: getProjectColor(project.name) }}
            />
            {project.name}
          </span>
        ))}
        {overflow > 0 && (
          <span className="project-overflow">+{overflow}</span>
        )}
      </>
    );
  };

  if (loading) {
    return (
      <div className="main-content">
        <header className="page-header">
          <h1 className="page-title">Users</h1>
        </header>
        <div style={{ padding: 24 }}>Loading...</div>
      </div>
    );
  }

  return (
    <div className="main-content">
      <header className="page-header">
        <h1 className="page-title">Users</h1>
        <div className="page-header-actions">
          <input
            type="text"
            className="search-input"
            placeholder="🔍 Search users…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Link to="/users/new" className="btn-primary">+ Add user</Link>
        </div>
      </header>

      <div className="table-container">
        <div className="table-header">
          <span className="table-header-cell user">USER</span>
          <span className="table-header-cell role">ROLE</span>
          <span className="table-header-cell projects">ASSIGNED PROJECTS</span>
          <span className="table-header-cell tasks">TASKS</span>
          <span className="table-header-cell status">STATUS</span>
          <span className="table-header-cell joined">JOINED</span>
          <span className="table-header-cell actions">ACTIONS</span>
        </div>

        <div className="table-body">
          {users.map((userItem) => (
            <div
              key={userItem.id}
              className={`table-row ${userItem.status === 'pending' ? 'pending' : ''}`}
            >
              <div className="table-cell user">
                {userItem.status === 'pending' ? (
                  <div className="user-avatar pending">?</div>
                ) : (
                  <div
                    className="user-avatar"
                    style={{ background: userItem.avatar_color }}
                  >
                    {userItem.initials}
                  </div>
                )}
                <div className="user-info">
                  <div className={`user-name ${userItem.status === 'pending' ? 'pending' : ''}`}>
                    {userItem.status === 'pending' ? 'Pending invite' : (userItem.full_name || userItem.email)}
                  </div>
                  <div className="user-email">{userItem.email}</div>
                </div>
              </div>

              <div className="table-cell role">
                {userItem.status === 'pending' ? (
                  <span className="role-badge pending">Pending</span>
                ) : (
                  <span className={`role-badge ${userItem.role}`}>
                    {userItem.role === 'admin' ? 'Admin' : 'Member'}
                  </span>
                )}
              </div>

              <div className="table-cell projects">
                {renderProjects(userItem)}
              </div>

              <div className="table-cell tasks">
                <span className={`task-count ${userItem.status === 'pending' ? 'empty' : ''}`}>
                  {userItem.status === 'pending' ? '—' : userItem.task_count}
                </span>
              </div>

              <div className="table-cell status">
                <span className={`status-badge ${userItem.status}`}>
                  {userItem.status === 'active' ? 'Active' : 'Pending'}
                </span>
              </div>

              <div className="table-cell joined">
                <span className="joined-date">{formatDate(userItem.joined_at)}</span>
              </div>

              <div className="table-cell actions">
                {userItem.status === 'pending' ? (
                  <>
                    <button
                      className="action-btn resend"
                      onClick={() => handleResend(userItem)}
                    >
                      Resend
                    </button>
                    <button
                      className="action-btn remove"
                      onClick={() => handleRevoke(userItem)}
                    >
                      Revoke
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      className="action-btn edit"
                      onClick={() => navigate(`/users/${userItem.id}/edit`)}
                    >
                      Edit
                    </button>
                    <button
                      className="action-btn remove"
                      onClick={() => handleRemove(userItem)}
                    >
                      Remove
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}

          <Link to="/users/new" className="add-user-row">
            <span className="add-user-text">+ Invite a new user</span>
          </Link>
        </div>
      </div>

      <footer className="page-footer">
        <div className="footer-stat">
          <span className="footer-stat-label">Total users</span>
          <span className="footer-stat-value">{stats?.total ?? 0}</span>
        </div>
        <div className="footer-stat">
          <span className="footer-stat-label">Admins</span>
          <span className="footer-stat-value admins">{stats?.admins ?? 0}</span>
        </div>
        <div className="footer-stat">
          <span className="footer-stat-label">Members</span>
          <span className="footer-stat-value members">{stats?.members ?? 0}</span>
        </div>
        <div className="footer-stat">
          <span className="footer-stat-label">Active</span>
          <span className="footer-stat-value active">{stats?.active ?? 0}</span>
        </div>
        <div className="footer-stat">
          <span className="footer-stat-label">Pending</span>
          <span className="footer-stat-value pending">{stats?.pending ?? 0}</span>
        </div>
        <div className="footer-stat">
          <span className="footer-stat-label">Total tasks</span>
          <span className="footer-stat-value tasks">{stats?.total_tasks ?? 0}</span>
        </div>
      </footer>
    </div>
  );
}

// Create/Edit Project Page
interface ProjectFormState {
  name: string;
  description: string;
  status: ProjectStatus;
  due_date: string;
  member_ids: string[];
}

function CreateEditProjectPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [form, setForm] = useState<ProjectFormState>({
    name: '',
    description: '',
    status: 'planning',
    due_date: '',
    member_ids: [],
  });
  const [project, setProject] = useState<ProjectDetailResponse | null>(null);
  const [allUsers, setAllUsers] = useState<UserResponse[]>([]);
  const [selectedMembers, setSelectedMembers] = useState<MemberSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showMemberPicker, setShowMemberPicker] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch all users for member picker
        const usersRes = await listUsers({ page_size: 100 });
        setAllUsers(usersRes.items.filter(u => u.status === 'active'));

        if (isEdit && id) {
          const projectRes = await getProject(id);
          setProject(projectRes);
          setForm({
            name: projectRes.name,
            description: projectRes.description || '',
            status: projectRes.status,
            due_date: projectRes.due_date || '',
            member_ids: projectRes.members.map(m => m.id),
          });
          setSelectedMembers(projectRes.members);
        }
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id, isEdit]);

  const handleSubmit = async () => {
    if (!form.name.trim()) {
      alert('Project name is required');
      return;
    }

    setSaving(true);
    try {
      const data: CreateProjectRequest | UpdateProjectRequest = {
        name: form.name,
        description: form.description || null,
        status: form.status,
        due_date: form.due_date || null,
        member_ids: form.member_ids,
      };

      if (isEdit && id) {
        await updateProject(id, data);
      } else {
        await createProject(data as CreateProjectRequest);
      }
      navigate('/projects');
    } catch (error) {
      console.error('Failed to save project:', error);
      alert('Failed to save project');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    if (!window.confirm('Delete this project permanently? This will remove all tasks and data.')) {
      return;
    }
    try {
      await deleteProject(id);
      navigate('/projects');
    } catch (error) {
      console.error('Failed to delete project:', error);
      alert('Failed to delete project');
    }
  };

  const handleAddMember = (userItem: UserResponse) => {
    if (form.member_ids.includes(userItem.id)) return;
    setForm(prev => ({ ...prev, member_ids: [...prev.member_ids, userItem.id] }));
    setSelectedMembers(prev => [...prev, {
      id: userItem.id,
      full_name: userItem.full_name,
      email: userItem.email,
      avatar_color: userItem.avatar_color,
      initials: userItem.initials,
    }]);
    setShowMemberPicker(false);
  };

  const handleRemoveMember = (memberId: string) => {
    setForm(prev => ({ ...prev, member_ids: prev.member_ids.filter(mid => mid !== memberId) }));
    setSelectedMembers(prev => prev.filter(m => m.id !== memberId));
  };

  const availableUsers = allUsers.filter(u => !form.member_ids.includes(u.id));

  if (loading) {
    return (
      <div className="main-content">
        <div className="project-form-header">
          <div className="breadcrumb">
            <Link to="/projects" className="breadcrumb-link">Projects</Link>
            <span className="breadcrumb-separator"> / </span>
            <span className="breadcrumb-current">{isEdit ? 'Edit' : 'Create'}</span>
          </div>
        </div>
        <div style={{ padding: 24 }}>Loading...</div>
      </div>
    );
  }

  return (
    <div className="main-content">
      <div className="project-form-header">
        <div className="breadcrumb">
          <Link to="/projects" className="breadcrumb-link">Projects</Link>
          <span className="breadcrumb-separator"> / </span>
          <span className="breadcrumb-current">
            {isEdit ? `Edit — ${project?.name || ''}` : 'Create'}
          </span>
        </div>
      </div>

      <div className="project-form-container">
        <div className="project-form-card">
          <div className="project-form-card-header">
            <h2 className="project-form-title">Project details</h2>
            <div className="project-form-tabs">
              <button
                className={`project-form-tab ${isEdit ? 'active' : ''}`}
                disabled={!isEdit}
              >
                Update
              </button>
              <button
                className={`project-form-tab ${!isEdit ? 'active' : ''}`}
                disabled={isEdit}
              >
                Create
              </button>
            </div>
          </div>

          <div className="project-form-body">
            <div className="form-group">
              <label className="form-label">Project name *</label>
              <input
                type="text"
                className="form-input focused"
                value={form.name}
                onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Enter project name"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                value={form.description}
                onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Enter project description"
                rows={3}
              />
            </div>

            <div className="form-row">
              <div className="form-group half">
                <label className="form-label">Status</label>
                <div className="form-select-wrapper">
                  <select
                    className="form-select"
                    value={form.status}
                    onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as ProjectStatus }))}
                  >
                    <option value="on_track">On track</option>
                    <option value="at_risk">At risk</option>
                    <option value="planning">Planning</option>
                    <option value="overdue">Overdue</option>
                  </select>
                  <span className={`status-preview ${form.status.replace('_', '-')}`}>
                    {form.status === 'on_track' ? 'On track' :
                     form.status === 'at_risk' ? 'At risk' :
                     form.status === 'planning' ? 'Planning' : 'Overdue'}
                  </span>
                </div>
              </div>
              <div className="form-group half-wide">
                <label className="form-label">Due date</label>
                <div className="form-date-wrapper">
                  <input
                    type="date"
                    className="form-date-input"
                    value={form.due_date}
                    onChange={(e) => setForm(prev => ({ ...prev, due_date: e.target.value }))}
                  />
                  <span className="form-date-icon">📅</span>
                </div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Members</label>
              <div className="members-input">
                {selectedMembers.map((member) => (
                  <div
                    key={member.id}
                    className="member-chip"
                    style={{ background: member.avatar_color }}
                    title={member.full_name || member.email}
                  >
                    {member.initials}
                  </div>
                ))}
                <div className="add-member-btn-wrapper">
                  <button
                    type="button"
                    className="add-member-btn"
                    onClick={() => setShowMemberPicker(!showMemberPicker)}
                  >
                    +
                  </button>
                  <span className="add-member-text" onClick={() => setShowMemberPicker(!showMemberPicker)}>
                    Add member…
                  </span>
                  {showMemberPicker && availableUsers.length > 0 && (
                    <div className="member-picker-dropdown">
                      {availableUsers.map((userItem) => (
                        <div
                          key={userItem.id}
                          className="member-picker-item"
                          onClick={() => handleAddMember(userItem)}
                        >
                          <div
                            className="member-picker-avatar"
                            style={{ background: userItem.avatar_color }}
                          >
                            {userItem.initials}
                          </div>
                          <div className="member-picker-info">
                            <div className="member-picker-name">{userItem.full_name || userItem.email}</div>
                            <div className="member-picker-email">{userItem.email}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              {selectedMembers.length > 0 && (
                <div className="selected-members-list">
                  {selectedMembers.map((member) => (
                    <span key={member.id} className="selected-member-tag">
                      {member.full_name || member.email}
                      <button
                        type="button"
                        className="remove-member-btn"
                        onClick={() => handleRemoveMember(member.id)}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {isEdit && project && (
              <div className="task-summary-box">
                <div className="task-summary-label">Task summary</div>
                <div className="task-summary-stats">
                  <span className="task-stat">{project.task_summary.completed} completed</span>
                  <span className="task-stat">{project.task_summary.in_progress} in progress</span>
                  <span className="task-stat overdue">{project.task_summary.overdue} overdue</span>
                </div>
                <div className="task-progress-bar">
                  <div
                    className="task-progress-fill"
                    style={{ width: `${project.progress}%` }}
                  />
                </div>
              </div>
            )}

            {isEdit && (
              <div className="danger-zone">
                <div className="danger-zone-header">
                  <span className="danger-zone-title">Danger zone</span>
                </div>
                <p className="danger-zone-text">
                  Deleting this project will permanently remove all tasks and data.
                </p>
                <button
                  type="button"
                  className="danger-zone-btn"
                  onClick={handleDelete}
                >
                  Delete
                </button>
              </div>
            )}
          </div>

          <div className="project-form-footer">
            <button
              type="button"
              className="btn-cancel"
              onClick={() => navigate('/projects')}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn-save"
              onClick={handleSubmit}
              disabled={saving}
            >
              {saving ? 'Saving...' : (isEdit ? 'Save changes' : 'Create')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Avatar color options
const AVATAR_COLORS = [
  '#818CF8',
  '#F472B6',
  '#34D399',
  '#FBBF24',
  '#60A5FA',
  '#F87171',
];

// Create/Edit User Page
interface UserFormState {
  full_name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  avatar_color: string;
  project_ids: string[];
}

function CreateEditUserPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [form, setForm] = useState<UserFormState>({
    full_name: '',
    email: '',
    role: 'member',
    status: 'active',
    avatar_color: '#818CF8',
    project_ids: [],
  });
  const [, setUser] = useState<UserDetailResponse | null>(null);
  const [allProjects, setAllProjects] = useState<ProjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch all projects for assignment
        const projectsRes = await listProjects({ page_size: 100 });
        setAllProjects(projectsRes.items.map(p => ({
          id: p.id,
          name: p.name,
          status: p.status,
          due_date: p.due_date,
          completed_tasks: p.completed_tasks,
          total_tasks: p.total_tasks,
        })));

        if (isEdit && id) {
          const userRes = await getUser(id);
          setUser(userRes);
          setForm({
            full_name: userRes.full_name || '',
            email: userRes.email,
            role: userRes.role,
            status: userRes.status,
            avatar_color: userRes.avatar_color,
            project_ids: userRes.assigned_projects.map(p => p.id),
          });
        }
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id, isEdit]);

  const handleSubmit = async () => {
    if (!form.email.trim()) {
      alert('Email is required');
      return;
    }

    setSaving(true);
    try {
      if (isEdit && id) {
        const data: UpdateUserRequest = {
          full_name: form.full_name || null,
          email: form.email,
          role: form.role,
          status: form.status,
          avatar_color: form.avatar_color,
          project_ids: form.project_ids,
        };
        await updateUser(id, data);
      } else {
        const data: CreateUserRequest = {
          full_name: form.full_name || null,
          email: form.email,
          role: form.role,
          avatar_color: form.avatar_color,
        };
        await createUser(data);
      }
      navigate('/users');
    } catch (error) {
      console.error('Failed to save user:', error);
      alert('Failed to save user');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    if (!id) return;
    if (!window.confirm('Remove this user? This will revoke access and unassign all projects.')) {
      return;
    }
    try {
      await deleteUser(id);
      navigate('/users');
    } catch (error) {
      console.error('Failed to remove user:', error);
      alert('Failed to remove user');
    }
  };

  const toggleProject = (projectId: string) => {
    setForm(prev => ({
      ...prev,
      project_ids: prev.project_ids.includes(projectId)
        ? prev.project_ids.filter(pid => pid !== projectId)
        : [...prev.project_ids, projectId],
    }));
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'on_track': return 'on-track';
      case 'at_risk': return 'at-risk';
      case 'planning': return 'planning';
      case 'overdue': return 'overdue';
      default: return '';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'on_track': return 'On track';
      case 'at_risk': return 'At risk';
      case 'planning': return 'Planning';
      case 'overdue': return 'Overdue';
      default: return status;
    }
  };

  const assignedProjects = allProjects.filter(p => form.project_ids.includes(p.id));
  const totalTasksAssigned = assignedProjects.reduce((sum, p) => sum + p.completed_tasks, 0);

  if (loading) {
    return (
      <div className="main-content">
        <div className="user-form-header">
          <div className="breadcrumb">
            <Link to="/users" className="breadcrumb-link">Users</Link>
            <span className="breadcrumb-separator"> / </span>
            <span className="breadcrumb-current">{isEdit ? 'Edit user' : 'Add user'}</span>
          </div>
        </div>
        <div style={{ padding: 24 }}>Loading...</div>
      </div>
    );
  }

  return (
    <div className="main-content">
      <div className="user-form-header">
        <div className="breadcrumb">
          <Link to="/users" className="breadcrumb-link">Users</Link>
          <span className="breadcrumb-separator"> / </span>
          <span className="breadcrumb-current">Add / Edit user</span>
        </div>
        <div className="user-form-tabs">
          <button
            className={`user-form-tab ${!isEdit ? 'active' : ''}`}
            disabled={isEdit}
          >
            Add
          </button>
          <button
            className={`user-form-tab ${isEdit ? 'active' : ''}`}
            disabled={!isEdit}
          >
            Edit
          </button>
        </div>
      </div>

      <div className="user-form-container">
        {/* Left panel - User details */}
        <div className="user-form-card user-details-card">
          <div className="user-form-card-header">
            <h2 className="user-form-title">User details</h2>
          </div>

          <div className="user-form-body">
            <div className="form-group">
              <label className="form-label">Full name *</label>
              <input
                type="text"
                className="form-input focused"
                value={form.full_name}
                onChange={(e) => setForm(prev => ({ ...prev, full_name: e.target.value }))}
                placeholder="Enter full name"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Email *</label>
              <input
                type="email"
                className="form-input"
                value={form.email}
                onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                placeholder="Enter email address"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Role</label>
              <div className="role-selector">
                <button
                  type="button"
                  className={`role-option ${form.role === 'admin' ? 'selected' : ''}`}
                  onClick={() => setForm(prev => ({ ...prev, role: 'admin' }))}
                >
                  Admin
                </button>
                <button
                  type="button"
                  className={`role-option ${form.role === 'member' ? 'selected' : ''}`}
                  onClick={() => setForm(prev => ({ ...prev, role: 'member' }))}
                >
                  Member
                </button>
              </div>
            </div>

            {isEdit && (
              <div className="form-group">
                <label className="form-label">Status</label>
                <div className="status-select-wrapper">
                  <select
                    className="status-select"
                    value={form.status}
                    onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as UserStatus }))}
                  >
                    <option value="active">Active</option>
                    <option value="pending">Pending</option>
                  </select>
                  <span className={`user-status-badge ${form.status}`}>
                    {form.status === 'active' ? 'Active' : 'Pending'}
                  </span>
                  <span className="status-chevron">⌄</span>
                </div>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Avatar color</label>
              <div className="avatar-color-picker">
                {AVATAR_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`avatar-color-option ${form.avatar_color === color ? 'selected' : ''}`}
                    style={{ background: color }}
                    onClick={() => setForm(prev => ({ ...prev, avatar_color: color }))}
                  />
                ))}
              </div>
            </div>

            {isEdit && (
              <div className="user-danger-zone">
                <div className="danger-zone-content">
                  <span className="danger-zone-title">Remove user</span>
                  <span className="danger-zone-text">This will revoke access and unassign all projects.</span>
                </div>
                <button
                  type="button"
                  className="danger-zone-btn"
                  onClick={handleRemove}
                >
                  Remove
                </button>
              </div>
            )}
          </div>

          <div className="user-form-footer">
            <button
              type="button"
              className="btn-cancel"
              onClick={() => navigate('/users')}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn-save-user"
              onClick={handleSubmit}
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save user'}
            </button>
          </div>
        </div>

        {/* Right panel - Assign projects */}
        <div className="user-form-card assign-projects-card">
          <div className="user-form-card-header">
            <h2 className="user-form-title">Assign projects</h2>
            <span className="assign-count">
              {form.project_ids.length} of {allProjects.length} assigned
            </span>
          </div>

          <div className="user-form-body projects-list-body">
            {allProjects.map((project) => {
              const isAssigned = form.project_ids.includes(project.id);
              return (
                <div
                  key={project.id}
                  className={`project-row ${isAssigned ? 'assigned' : ''}`}
                  onClick={() => toggleProject(project.id)}
                >
                  <div
                    className="project-color-dot"
                    style={{ background: getProjectColor(project.name) }}
                  />
                  <span className={`project-row-name ${isAssigned ? '' : 'unassigned'}`}>
                    {project.name}
                  </span>
                  <span className={`project-status-pill ${getStatusBadgeClass(project.status)} ${isAssigned ? '' : 'unassigned'}`}>
                    {getStatusLabel(project.status)}
                  </span>
                  <span className={`project-due-date ${isAssigned ? '' : 'unassigned'}`}>
                    {project.due_date ? formatDate(project.due_date) : ''}
                  </span>
                  <span className={`project-tasks ${isAssigned ? '' : 'unassigned'}`}>
                    {project.completed_tasks}/{project.total_tasks} tasks
                  </span>
                  <div className={`project-toggle ${isAssigned ? 'on' : 'off'}`}>
                    <div className="toggle-knob" />
                  </div>
                </div>
              );
            })}

            {/* Summary row */}
            <div className="project-summary-row">
              <div className="summary-left">
                <span className="summary-label">Assigned to</span>
                <span className="summary-value">
                  {assignedProjects.length > 0
                    ? assignedProjects.map(p => p.name).join(', ')
                    : 'No projects assigned'}
                </span>
              </div>
              <div className="summary-right">
                <span className="summary-label">Total tasks assigned</span>
                <span className="summary-count">{totalTasksAssigned}</span>
              </div>
            </div>
          </div>

          <div className="user-form-footer">
            <button
              type="button"
              className="btn-cancel"
              onClick={() => navigate('/users')}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn-save"
              onClick={handleSubmit}
              disabled={saving}
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Placeholder pages for other routes
function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="main-content">
      <header className="page-header">
        <h1 className="page-title">{title}</h1>
      </header>
      <div style={{ padding: 24 }}>Coming soon...</div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter basename={BASE}>
      <div className="app-layout">
        <Sidebar />
        <Routes>
          <Route path="/" element={<UsersPage />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="/users/new" element={<CreateEditUserPage />} />
          <Route path="/users/:id/edit" element={<CreateEditUserPage />} />
          <Route path="/projects" element={<PlaceholderPage title="Projects" />} />
          <Route path="/projects/new" element={<CreateEditProjectPage />} />
          <Route path="/projects/:id/edit" element={<CreateEditProjectPage />} />
          <Route path="/dashboard" element={<PlaceholderPage title="Dashboard" />} />
          <Route path="/settings" element={<PlaceholderPage title="Settings" />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;