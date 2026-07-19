import { useState, useEffect } from 'react';
import { Routes, Route, Link, useParams, useNavigate } from 'react-router-dom';
import { listProjects, deleteProject, getProject, createProject, updateProject, listUsers, deleteUser, resendUserInvite } from './api-client';
import type { ProjectResponse, ProjectStatus, ProjectDetailResponse, ProjectCreateRequest, ProjectUpdateRequest, UserSummary, UserResponse, UserRole, UserStatus } from './types';
import UserFormPage from './components/UserFormPage';

function getStatusClass(status: ProjectStatus): string {
  switch (status) {
    case 'on_track':
      return 'on-track';
    case 'at_risk':
      return 'at-risk';
    case 'planning':
      return 'planning';
    case 'completed':
      return 'completed';
    default:
      return '';
  }
}

function getStatusLabel(status: ProjectStatus): string {
  switch (status) {
    case 'on_track':
      return 'On track';
    case 'at_risk':
      return 'At risk';
    case 'planning':
      return 'Planning';
    case 'completed':
      return 'Completed';
    default:
      return status;
  }
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getInitials(name: string): string {
  const parts = name.split(' ');
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
}

function getProgressColor(status: ProjectStatus): string {
  switch (status) {
    case 'on_track':
      return '#6366F1';
    case 'at_risk':
      return '#F472B6';
    case 'planning':
      return '#FBBF24';
    case 'completed':
      return '#34D399';
    default:
      return '#6366F1';
  }
}

function isOverdue(dueDate: string | null, status: ProjectStatus): boolean {
  if (!dueDate || status === 'completed') return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate);
  return due < today;
}

function getRoleClass(role: UserRole): string {
  switch (role) {
    case 'admin':
      return 'role-admin';
    case 'member':
      return 'role-member';
    default:
      return '';
  }
}

function getRoleLabel(role: UserRole): string {
  switch (role) {
    case 'admin':
      return 'Admin';
    case 'member':
      return 'Member';
    default:
      return role;
  }
}

function getUserStatusClass(status: UserStatus): string {
  switch (status) {
    case 'active':
      return 'user-status-active';
    case 'inactive':
      return 'user-status-inactive';
    case 'pending':
      return 'user-status-pending';
    default:
      return '';
  }
}

function getUserStatusLabel(status: UserStatus): string {
  switch (status) {
    case 'active':
      return 'Active';
    case 'inactive':
      return 'Inactive';
    case 'pending':
      return 'Pending';
    default:
      return status;
  }
}

function formatJoinedDate(joinedAt: string | null, invitedAt: string, status: UserStatus): string {
  if (status === 'pending') {
    const date = new Date(invitedAt);
    return `Invited ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
  }
  if (joinedAt) {
    const date = new Date(joinedAt);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  return '';
}

function getProjectStatusColor(status: ProjectStatus): string {
  switch (status) {
    case 'on_track':
      return '#6366F1';
    case 'at_risk':
      return '#F472B6';
    case 'planning':
      return '#FBBF24';
    case 'completed':
      return '#34D399';
    default:
      return '#6366F1';
  }
}

function ProjectsListPage() {
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadProjects();
  }, []);

  async function loadProjects() {
    try {
      setLoading(true);
      const response = await listProjects({ sort_by: 'due_date', order: 'asc' });
      setProjects(response.items);
      setError(null);
    } catch (err) {
      setError('Failed to load projects');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(projectId: string, projectName: string) {
    if (!window.confirm(`Are you sure you want to delete "${projectName}"? This action cannot be undone.`)) {
      return;
    }
    try {
      await deleteProject(projectId);
      setProjects(projects.filter((p) => p.id !== projectId));
    } catch (err) {
      console.error('Failed to delete project:', err);
      alert('Failed to delete project');
    }
  }

  if (loading) {
    return (
      <div className="app">
        <header className="header">
          <h1 className="header-title">Projects</h1>
          <Link to="/projects/new" className="btn btn-primary">+ New project</Link>
        </header>
        <div className="loading">Loading...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app">
        <header className="header">
          <h1 className="header-title">Projects</h1>
          <Link to="/projects/new" className="btn btn-primary">+ New project</Link>
        </header>
        <div className="empty-state">
          <p>{error}</p>
          <button className="btn btn-primary" onClick={loadProjects}>Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="header">
        <h1 className="header-title">Projects</h1>
        <Link to="/projects/new" className="btn btn-primary">+ New project</Link>
      </header>
      <div className="table-container">
        <table className="table">
          <thead className="table-header">
            <tr>
              <th>NAME</th>
              <th>STATUS</th>
              <th>DUE DATE</th>
              <th>MEMBERS</th>
              <th>TASKS</th>
              <th>PROGRESS</th>
              <th>ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((project) => (
              <tr key={project.id} className="table-row">
                <td>
                  <div className="project-name-cell">
                    <div
                      className="project-icon"
                      style={{
                        backgroundColor: getProgressColor(project.status),
                      }}
                    />
                    <span className="project-name">{project.name}</span>
                  </div>
                </td>
                <td>
                  <span className={`status-badge ${getStatusClass(project.status)}`}>
                    {getStatusLabel(project.status)}
                  </span>
                </td>
                <td>
                  <span
                    className={`due-date ${isOverdue(project.due_date, project.status) ? 'overdue' : ''}`}
                  >
                    {formatDate(project.due_date)}
                  </span>
                </td>
                <td>
                  <div className="members-cell">
                    {project.members.slice(0, 3).map((member) => (
                      <div
                        key={member.id}
                        className="avatar"
                        style={{ backgroundColor: member.avatar_color || '#818CF8' }}
                        title={member.full_name}
                      >
                        {getInitials(member.full_name)}
                      </div>
                    ))}
                  </div>
                </td>
                <td>
                  <span className="tasks-text">
                    {project.completed_tasks} / {project.task_count}
                  </span>
                </td>
                <td>
                  <div className="progress-cell">
                    <div className="progress-bar">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${project.progress_percentage}%`,
                          backgroundColor: getProgressColor(project.status),
                        }}
                      />
                    </div>
                    <span className="progress-text">{project.progress_percentage}%</span>
                  </div>
                </td>
                <td>
                  <div className="actions-cell">
                    <Link to={`/projects/${project.id}`} className="btn btn-text">Edit</Link>
                    <button
                      className="btn btn-danger"
                      onClick={() => handleDelete(project.id, project.name)}
                    >
                      Del
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            <tr className="add-row">
              <td colSpan={7}>
                <Link to="/projects/new" className="add-project-btn">+ Add a project</Link>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface ProjectFormState {
  name: string;
  description: string;
  status: ProjectStatus;
  due_date: string;
  member_ids: string[];
}

const DEFAULT_AVATAR_COLORS = ['#818CF8', '#F472B6', '#34D399', '#FBBF24', '#6366F1', '#EC4899'];

function getDefaultAvatarColor(index: number): string {
  return DEFAULT_AVATAR_COLORS[index % DEFAULT_AVATAR_COLORS.length];
}

function ProjectFormPage() {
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
  const [projectDetail, setProjectDetail] = useState<ProjectDetailResponse | null>(null);
  const [members, setMembers] = useState<UserSummary[]>([]);
  const [availableUsers, setAvailableUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [memberSearch, setMemberSearch] = useState('');
  const [showMemberDropdown, setShowMemberDropdown] = useState(false);

  useEffect(() => {
    loadData();
  }, [id]);

  async function loadData() {
    try {
      setLoading(true);
      setError(null);

      // Load available users
      const usersResponse = await listUsers({ page_size: 100 });
      setAvailableUsers(usersResponse.items);

      if (id) {
        // Load project details for edit
        const project = await getProject(id);
        setProjectDetail(project);
        setForm({
          name: project.name,
          description: project.description || '',
          status: project.status,
          due_date: project.due_date || '',
          member_ids: project.members.map((m) => m.id),
        });
        setMembers(project.members);
      }
    } catch (err) {
      setError('Failed to load data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      alert('Project name is required');
      return;
    }

    try {
      setSaving(true);
      const data: ProjectCreateRequest | ProjectUpdateRequest = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        status: form.status,
        due_date: form.due_date || null,
        member_ids: form.member_ids,
      };

      if (isEdit && id) {
        await updateProject(id, data);
      } else {
        await createProject(data as ProjectCreateRequest);
      }
      navigate('/projects');
    } catch (err) {
      console.error('Failed to save project:', err);
      alert('Failed to save project');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!id) return;
    if (!window.confirm('Deleting this project will permanently remove all tasks and data. Are you sure?')) {
      return;
    }
    try {
      await deleteProject(id);
      navigate('/projects');
    } catch (err) {
      console.error('Failed to delete project:', err);
      alert('Failed to delete project');
    }
  }

  function handleAddMember(user: UserResponse) {
    if (form.member_ids.includes(user.id)) return;
    setForm({ ...form, member_ids: [...form.member_ids, user.id] });
    setMembers([...members, {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      avatar_color: user.avatar_color,
    }]);
    setMemberSearch('');
    setShowMemberDropdown(false);
  }

  function handleRemoveMember(userId: string) {
    setForm({ ...form, member_ids: form.member_ids.filter((id) => id !== userId) });
    setMembers(members.filter((m) => m.id !== userId));
  }

  const filteredUsers = availableUsers.filter(
    (user) =>
      !form.member_ids.includes(user.id) &&
      (user.full_name.toLowerCase().includes(memberSearch.toLowerCase()) ||
        user.email.toLowerCase().includes(memberSearch.toLowerCase()))
  );

  if (loading) {
    return (
      <div className="app">
        <header className="header">
          <div className="breadcrumb">
            <Link to="/projects" className="breadcrumb-link">Projects</Link>
            <span className="breadcrumb-separator"> / </span>
            <span className="breadcrumb-current">{isEdit ? 'Edit' : 'Create'}</span>
          </div>
        </header>
        <div className="loading">Loading...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app">
        <header className="header">
          <div className="breadcrumb">
            <Link to="/projects" className="breadcrumb-link">Projects</Link>
            <span className="breadcrumb-separator"> / </span>
            <span className="breadcrumb-current">{isEdit ? 'Edit' : 'Create'}</span>
          </div>
        </header>
        <div className="empty-state">
          <p>{error}</p>
          <button className="btn btn-primary" onClick={loadData}>Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="header">
        <div className="breadcrumb">
          <Link to="/projects" className="breadcrumb-link">Projects</Link>
          <span className="breadcrumb-separator"> / </span>
          <span className="breadcrumb-current">
            {isEdit ? `Edit — ${projectDetail?.name || ''}` : 'Create'}
          </span>
        </div>
      </header>

      <div className="form-container">
        <form className="form-card" onSubmit={handleSubmit}>
          <div className="form-header">
            <h2 className="form-title">Project details</h2>
            <div className="form-tabs">
              <span className={`form-tab ${isEdit ? 'active' : ''}`}>Update</span>
              <span className={`form-tab ${!isEdit ? 'active' : ''}`}>Create</span>
            </div>
          </div>

          <div className="form-body">
            <div className="form-group">
              <label className="form-label">Project name *</label>
              <input
                type="text"
                className="form-input focused"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Enter project name"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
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
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as ProjectStatus })}
                  >
                    <option value="planning">Planning</option>
                    <option value="on_track">On track</option>
                    <option value="at_risk">At risk</option>
                    <option value="completed">Completed</option>
                  </select>
                  <span className={`status-preview ${getStatusClass(form.status)}`}>
                    {getStatusLabel(form.status)}
                  </span>
                </div>
              </div>

              <div className="form-group form-group-large">
                <label className="form-label">Due date</label>
                <div className="form-date-wrapper">
                  <input
                    type="date"
                    className="form-input form-date-input"
                    value={form.due_date}
                    onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                  />
                  <span className="form-date-icon">📅</span>
                </div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Members</label>
              <div className="members-input-wrapper">
                <div className="members-input">
                  {members.map((member, index) => (
                    <div
                      key={member.id}
                      className="member-avatar"
                      style={{ backgroundColor: member.avatar_color || getDefaultAvatarColor(index) }}
                      title={member.full_name}
                      onClick={() => handleRemoveMember(member.id)}
                    >
                      {getInitials(member.full_name)}
                    </div>
                  ))}
                  <div className="member-add-btn" onClick={() => setShowMemberDropdown(!showMemberDropdown)}>
                    <span>+</span>
                  </div>
                  <input
                    type="text"
                    className="member-search-input"
                    placeholder="Add member…"
                    value={memberSearch}
                    onChange={(e) => {
                      setMemberSearch(e.target.value);
                      setShowMemberDropdown(true);
                    }}
                    onFocus={() => setShowMemberDropdown(true)}
                  />
                </div>
                {showMemberDropdown && filteredUsers.length > 0 && (
                  <div className="member-dropdown">
                    {filteredUsers.slice(0, 5).map((user, index) => (
                      <div
                        key={user.id}
                        className="member-dropdown-item"
                        onClick={() => handleAddMember(user)}
                      >
                        <div
                          className="member-avatar-small"
                          style={{ backgroundColor: user.avatar_color || getDefaultAvatarColor(index) }}
                        >
                          {getInitials(user.full_name)}
                        </div>
                        <div className="member-dropdown-info">
                          <span className="member-dropdown-name">{user.full_name}</span>
                          <span className="member-dropdown-email">{user.email}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {isEdit && projectDetail && (
              <div className="task-summary">
                <span className="task-summary-label">Task summary</span>
                <div className="task-summary-stats">
                  <span className="task-stat">{projectDetail.task_summary.completed} completed</span>
                  <span className="task-stat">{projectDetail.task_summary.in_progress} in progress</span>
                  <span className="task-stat overdue">{projectDetail.task_summary.overdue} overdue</span>
                </div>
                <div className="task-summary-bar">
                  <div
                    className="task-summary-fill"
                    style={{
                      width: `${projectDetail.task_summary.total > 0 ? (projectDetail.task_summary.completed / projectDetail.task_summary.total) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {isEdit && (
              <div className="danger-zone">
                <div className="danger-zone-content">
                  <div>
                    <span className="danger-zone-title">Danger zone</span>
                    <p className="danger-zone-text">
                      Deleting this project will permanently remove all tasks and data.
                    </p>
                  </div>
                  <button type="button" className="btn btn-delete" onClick={handleDelete}>
                    Delete
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="form-footer">
            <button type="button" className="btn btn-cancel" onClick={() => navigate('/projects')}>
              Cancel
            </button>
            <button type="submit" className="btn btn-save" disabled={saving}>
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function UsersListPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadUsers();
  }, []);

  async function loadUsers() {
    try {
      setLoading(true);
      const response = await listUsers({ sort_by: 'full_name', order: 'asc' });
      setUsers(response.items);
      setError(null);
    } catch (err) {
      setError('Failed to load users');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleRemove(userId: string, userName: string) {
    if (!window.confirm(`This will revoke access and unassign all projects for "${userName}". Are you sure?`)) {
      return;
    }
    try {
      await deleteUser(userId);
      setUsers(users.filter((u) => u.id !== userId));
    } catch (err) {
      console.error('Failed to remove user:', err);
      alert('Failed to remove user');
    }
  }

  async function handleRevoke(userId: string, userEmail: string) {
    if (!window.confirm(`Are you sure you want to revoke the invitation for "${userEmail}"?`)) {
      return;
    }
    try {
      await deleteUser(userId);
      setUsers(users.filter((u) => u.id !== userId));
    } catch (err) {
      console.error('Failed to revoke invitation:', err);
      alert('Failed to revoke invitation');
    }
  }

  async function handleResend(userId: string) {
    try {
      await resendUserInvite(userId);
      alert('Invitation resent successfully');
    } catch (err) {
      console.error('Failed to resend invitation:', err);
      alert('Failed to resend invitation. Please wait before trying again.');
    }
  }

  if (loading) {
    return (
      <div className="app">
        <header className="header">
          <h1 className="header-title">Users</h1>
          <Link to="/users/new" className="btn btn-primary">+ Add user</Link>
        </header>
        <div className="loading">Loading...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app">
        <header className="header">
          <h1 className="header-title">Users</h1>
          <Link to="/users/new" className="btn btn-primary">+ Add user</Link>
        </header>
        <div className="empty-state">
          <p>{error}</p>
          <button className="btn btn-primary" onClick={loadUsers}>Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="header">
        <h1 className="header-title">Users</h1>
        <Link to="/users/new" className="btn btn-primary">+ Add user</Link>
      </header>
      <div className="table-container">
        <table className="table">
          <thead className="table-header">
            <tr>
              <th>USER</th>
              <th>ROLE</th>
              <th>ASSIGNED PROJECTS</th>
              <th>TASKS</th>
              <th>STATUS</th>
              <th>JOINED</th>
              <th>ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user, index) => (
              <tr key={user.id} className={`table-row ${user.status === 'pending' ? 'pending-row' : ''}`}>
                <td>
                  <div className="user-cell">
                    {user.status === 'pending' ? (
                      <div className="avatar-pending">
                        <span>?</span>
                      </div>
                    ) : (
                      <div
                        className="avatar"
                        style={{ backgroundColor: user.avatar_color || DEFAULT_AVATAR_COLORS[index % DEFAULT_AVATAR_COLORS.length] }}
                      >
                        {getInitials(user.full_name)}
                      </div>
                    )}
                    <div className="user-info">
                      <span className={`user-name ${user.status === 'pending' ? 'pending-text' : ''}`}>
                        {user.status === 'pending' ? 'Pending invite' : user.full_name}
                      </span>
                      <span className="user-email">{user.email}</span>
                    </div>
                  </div>
                </td>
                <td>
                  {user.status !== 'pending' && (
                    <span className={`role-badge ${getRoleClass(user.role)}`}>
                      {getRoleLabel(user.role)}
                    </span>
                  )}
                  {user.status === 'pending' && (
                    <span className="role-badge user-status-pending">
                      Pending
                    </span>
                  )}
                </td>
                <td>
                  {user.status === 'pending' ? (
                    <span className="no-projects">Not assigned yet</span>
                  ) : (
                    <div className="projects-cell">
                      {user.assigned_projects.slice(0, 2).map((project) => (
                        <div key={project.id} className="project-tag">
                          <div
                            className="project-tag-dot"
                            style={{ backgroundColor: getProjectStatusColor(project.status) }}
                          />
                          <span>{project.name}</span>
                        </div>
                      ))}
                      {user.assigned_projects.length > 2 && (
                        <span className="more-projects">+{user.assigned_projects.length - 2} more</span>
                      )}
                    </div>
                  )}
                </td>
                <td>
                  <span className={user.status === 'pending' ? 'tasks-pending' : 'tasks-text'}>
                    {user.status === 'pending' ? '—' : user.task_count}
                  </span>
                </td>
                <td>
                  <span className={`user-status-badge ${getUserStatusClass(user.status)}`}>
                    {getUserStatusLabel(user.status)}
                  </span>
                </td>
                <td>
                  <span className={`joined-date ${user.status === 'pending' ? 'pending-text' : ''}`}>
                    {formatJoinedDate(user.joined_at, user.invited_at, user.status)}
                  </span>
                </td>
                <td>
                  <div className="actions-cell">
                    {user.status === 'pending' ? (
                      <>
                        <button
                          className="btn btn-resend"
                          onClick={() => handleResend(user.id)}
                        >
                          Resend
                        </button>
                        <button
                          className="btn btn-danger"
                          onClick={() => handleRevoke(user.id, user.email)}
                        >
                          Revoke
                        </button>
                      </>
                    ) : (
                      <>
                        <Link to={`/users/${user.id}`} className="btn btn-text">Edit</Link>
                        <button
                          className="btn btn-danger"
                          onClick={() => handleRemove(user.id, user.full_name)}
                        >
                          Remove
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            <tr className="add-row">
              <td colSpan={7}>
                <Link to="/users/new" className="add-project-btn">+ Invite a new user</Link>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<ProjectsListPage />} />
      <Route path="/projects" element={<ProjectsListPage />} />
      <Route path="/projects/new" element={<ProjectFormPage />} />
      <Route path="/projects/:id" element={<ProjectFormPage />} />
      <Route path="/users" element={<UsersListPage />} />
      <Route path="/users/new" element={<UserFormPage />} />
      <Route path="/users/:id" element={<UserFormPage />} />
    </Routes>
  );
}

export default App;
