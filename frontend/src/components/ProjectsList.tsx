import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getProjects, deleteProject } from '../api-client';
import type { ProjectWithDetails, ProjectStats, ProjectStatus } from '../types';

// Status badge color mapping
const getStatusClass = (status: ProjectStatus): string => {
  switch (status) {
    case 'On track':
      return 'badge-on-track';
    case 'At risk':
      return 'badge-at-risk';
    case 'Planning':
      return 'badge-planning';
    case 'Overdue':
      return 'badge-overdue';
    default:
      return 'badge-planning';
  }
};

// Progress bar color mapping
const getProgressColor = (status: ProjectStatus): string => {
  switch (status) {
    case 'On track':
      return '#6366F1';
    case 'At risk':
      return '#F472B6';
    case 'Planning':
      return '#FBBF24';
    case 'Overdue':
      return '#EF4444';
    default:
      return '#6366F1';
  }
};

// Format date for display
const formatDate = (dateStr: string | null): string => {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

// Check if date is in the past
const isOverdue = (dateStr: string | null, status: ProjectStatus): boolean => {
  if (!dateStr || status === 'Overdue') return status === 'Overdue';
  const date = new Date(dateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return date < today && status !== 'On track';
};

export default function ProjectsList() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectWithDetails[]>([]);
  const [stats, setStats] = useState<ProjectStats | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const fetchProjects = async () => {
    try {
      const response = await getProjects(search || undefined);
      setProjects(response.projects);
      setStats(response.stats);
    } catch (error) {
      console.error('Failed to fetch projects:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [search]);

  const handleDelete = async (projectId: string) => {
    try {
      await deleteProject(projectId);
      setDeleteConfirm(null);
      fetchProjects();
    } catch (error) {
      console.error('Failed to delete project:', error);
    }
  };

  if (loading) {
    return (
      <div className="main-content">
        <div className="loading">Loading projects...</div>
      </div>
    );
  }

  return (
    <div className="main-content">
      <header className="page-header">
        <h1 className="page-title">Projects</h1>
        <div className="page-header-actions">
          <input
            type="text"
            className="search-input"
            placeholder="🔍 Search projects…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Link to="/projects/new" className="btn btn-primary">
            + New project
          </Link>
        </div>
      </header>

      <div className="data-table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: '25%' }}>NAME</th>
              <th style={{ width: '10%' }}>STATUS</th>
              <th style={{ width: '12%' }}>DUE DATE</th>
              <th style={{ width: '12%' }}>MEMBERS</th>
              <th style={{ width: '10%' }}>TASKS</th>
              <th style={{ width: '15%' }}>PROGRESS</th>
              <th style={{ width: '16%' }}>ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((project) => (
              <tr key={project.id}>
                <td>
                  <div className="project-cell">
                    <div
                      className="project-icon"
                      style={{
                        backgroundColor:
                          project.members[0]?.avatar_color || '#6366F1',
                      }}
                    />
                    <span className="project-cell-name">{project.name}</span>
                  </div>
                </td>
                <td>
                  <span className={`badge ${getStatusClass(project.status)}`}>
                    {project.status}
                  </span>
                </td>
                <td>
                  <span
                    className={`date-text ${
                      isOverdue(project.due_date, project.status)
                        ? 'danger'
                        : ''
                    }`}
                  >
                    {formatDate(project.due_date)}
                  </span>
                </td>
                <td>
                  <div className="avatar-group">
                    {project.members.slice(0, 3).map((member, idx) => (
                      <div
                        key={member.id}
                        className="avatar avatar-sm"
                        style={{
                          backgroundColor: member.avatar_color,
                          zIndex: 3 - idx,
                        }}
                        title={member.full_name}
                      >
                        {member.initials}
                      </div>
                    ))}
                    {project.members.length > 3 && (
                      <span className="avatar-overflow">
                        +{project.members.length - 3}
                      </span>
                    )}
                  </div>
                </td>
                <td>
                  <span className="tasks-text">
                    {project.task_summary.completed} / {project.task_summary.total}
                  </span>
                </td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    <div className="progress-bar">
                      <div
                        className="progress-bar-fill"
                        style={{
                          width: `${project.progress}%`,
                          backgroundColor: getProgressColor(project.status),
                        }}
                      />
                    </div>
                    <span className="progress-text">{project.progress}%</span>
                  </div>
                </td>
                <td>
                  <div className="actions-cell">
                    <button
                      className="btn-text primary"
                      onClick={() => navigate(`/projects/${project.id}/edit`)}
                    >
                      Edit
                    </button>
                    <button
                      className="btn-text danger"
                      onClick={() => setDeleteConfirm(project.id)}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="add-row">
          <Link to="/projects/new" className="add-row-text">
            + Add a project
          </Link>
        </div>
      </div>

      {stats && (
        <footer className="stats-footer">
          <div className="stat-item">
            <span className="stat-label">Total projects</span>
            <span className="stat-value primary">{stats.total}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">On track</span>
            <span className="stat-value success">{stats.on_track}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">At risk</span>
            <span className="stat-value warning">{stats.at_risk}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Planning</span>
            <span className="stat-value muted">{stats.planning}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Overdue</span>
            <span className="stat-value error">{stats.overdue}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Total tasks</span>
            <span className="stat-value accent">{stats.total_tasks}</span>
          </div>
        </footer>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="modal-title">Delete Project</h3>
            <p className="modal-message">
              Are you sure you want to delete this project? This action cannot
              be undone and will permanently remove all tasks and data.
            </p>
            <div className="modal-actions">
              <button
                className="btn btn-secondary"
                onClick={() => setDeleteConfirm(null)}
              >
                Cancel
              </button>
              <button
                className="btn btn-danger"
                onClick={() => handleDelete(deleteConfirm)}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
