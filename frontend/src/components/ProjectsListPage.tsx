import { useState, useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { list_projects, delete_project } from '../api-client';
import type { ProjectListItem, ProjectStatus } from '../types';

function getInitials(name: string | null, email: string): string {
  if (name) {
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  }
  return email.substring(0, 2).toUpperCase();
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

function formatStatus(status: ProjectStatus): string {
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

function getProgressColor(progress: number, status: ProjectStatus): string {
  if (status === 'at_risk') return 'warning';
  if (progress >= 70) return 'success';
  if (progress <= 20) return 'brand';
  return 'accent';
}

function isOverdue(dateStr: string | null, status: ProjectStatus): boolean {
  if (!dateStr || status === 'completed') return false;
  const dueDate = new Date(dateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return dueDate < today;
}

export default function ProjectsListPage() {
  const [projects, setProjects] = useState<ProjectListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadProjects();
  }, []);

  async function loadProjects() {
    try {
      setLoading(true);
      setError(null);
      const response = await list_projects({ sort_by: 'created_at', order: 'asc' });
      setProjects(response.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load projects');
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(projectId: string, projectName: string) {
    if (!window.confirm(`Delete "${projectName}"? This action cannot be undone.`)) {
      return;
    }
    try {
      await delete_project(projectId);
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete project');
    }
  }

  return (
    <>
      <header className="header">
        <nav className="header-nav">
          <NavLink to="/projects" className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}>
            Projects
          </NavLink>
          <NavLink to="/users" className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}>
            Users
          </NavLink>
        </nav>
        <Link to="/projects/new" className="btn btn-primary">
          + New project
        </Link>
      </header>

      <main className="main-content">
        <div className="table-container">
          <div className="table-header">
            <div className="table-header-cell">NAME</div>
            <div className="table-header-cell">STATUS</div>
            <div className="table-header-cell">DUE DATE</div>
            <div className="table-header-cell">MEMBERS</div>
            <div className="table-header-cell">TASKS</div>
            <div className="table-header-cell">PROGRESS</div>
            <div className="table-header-cell">ACTIONS</div>
          </div>

          {loading && (
            <div className="loading">Loading projects...</div>
          )}

          {error && (
            <div className="empty-state">
              <p>Error: {error}</p>
              <button className="btn btn-primary" onClick={loadProjects}>
                Retry
              </button>
            </div>
          )}

          {!loading && !error && projects.length === 0 && (
            <div className="empty-state">
              <p>No projects yet. Create your first project.</p>
              <Link to="/projects/new" className="btn btn-primary">
                + New project
              </Link>
            </div>
          )}

          {!loading && !error && projects.map((project) => (
            <div key={project.id} className="table-row">
              <div className="table-cell project-name-cell">
                <div
                  className="project-icon"
                  style={{ backgroundColor: project.members[0]?.avatar_color || '#6366F1' }}
                />
                <span className="project-name">{project.name}</span>
              </div>

              <div className="table-cell">
                <span className={`status-badge status-${project.status}`}>
                  {formatStatus(project.status)}
                </span>
              </div>

              <div className="table-cell">
                <span className={`due-date ${isOverdue(project.due_date, project.status) ? 'overdue' : ''}`}>
                  {formatDate(project.due_date)}
                </span>
              </div>

              <div className="table-cell members-cell">
                {project.members.slice(0, 2).map((member) => (
                  <div
                    key={member.id}
                    className="avatar"
                    style={{ backgroundColor: member.avatar_color || '#6366F1' }}
                    title={member.full_name || member.email}
                  >
                    {getInitials(member.full_name, member.email)}
                  </div>
                ))}
              </div>

              <div className="table-cell">
                <span className="tasks-text">
                  {project.task_summary.completed} / {project.task_summary.total}
                </span>
              </div>

              <div className="table-cell progress-cell">
                <div className="progress-bar">
                  <div
                    className={`progress-fill ${getProgressColor(project.progress, project.status)}`}
                    style={{ width: `${project.progress}%` }}
                  />
                </div>
                <span className="progress-text">{project.progress}%</span>
              </div>

              <div className="table-cell actions-cell">
                <Link to={`/projects/${project.id}`} className="action-link edit">
                  Edit
                </Link>
                <button
                  className="action-link delete"
                  onClick={() => handleDelete(project.id, project.name)}
                >
                  Del
                </button>
              </div>
            </div>
          ))}

          {!loading && !error && (
            <div className="add-project-row">
              <Link to="/projects/new" className="add-project-text">
                + Add a project
              </Link>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
