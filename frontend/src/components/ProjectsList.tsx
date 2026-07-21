import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { ProjectWithDetails, ProjectStats } from '../types';
import { getProjects, getProjectStats, deleteProject } from '../api-client';

const STATUS_COLORS: Record<string, string> = {
  on_track: '#34D399',
  at_risk: '#F472B6',
  planning: '#FBBF24',
  overdue: '#EF4444',
};

const STATUS_LABELS: Record<string, string> = {
  on_track: 'On track',
  at_risk: 'At risk',
  planning: 'Planning',
  overdue: 'Overdue',
};

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function isOverdue(dateStr: string | null, status: string): boolean {
  if (!dateStr || status === 'overdue') return status === 'overdue';
  const today = new Date();
  const dueDate = new Date(dateStr);
  return dueDate < today;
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

export default function ProjectsList() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectWithDetails[]>([]);
  const [stats, setStats] = useState<ProjectStats | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; project: ProjectWithDetails | null }>({
    isOpen: false,
    project: null,
  });

  useEffect(() => {
    loadData();
  }, [search]);

  async function loadData() {
    try {
      const [projectsData, statsData] = await Promise.all([
        getProjects(search || undefined),
        getProjectStats(),
      ]);
      setProjects(projectsData);
      setStats(statsData);
    } catch (error) {
      console.error('Failed to load projects:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (!deleteModal.project) return;
    try {
      await deleteProject(deleteModal.project.id);
      setDeleteModal({ isOpen: false, project: null });
      loadData();
    } catch (error) {
      console.error('Failed to delete project:', error);
    }
  }

  function getProgressColor(status: string): string {
    return STATUS_COLORS[status] || '#6366F1';
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <div className="page-header-actions">
          <input
            type="text"
            className="search-input"
            placeholder="🔍 Search projects…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Link to="/projects/new" className="btn btn-primary">+ New project</Link>
        </div>
      </div>

      {loading ? (
        <div className="loading">Loading projects...</div>
      ) : (
        <div className="table-container projects-table">
          <div className="table-header">
            <span className="table-header-cell">NAME</span>
            <span className="table-header-cell">STATUS</span>
            <span className="table-header-cell">DUE DATE</span>
            <span className="table-header-cell">MEMBERS</span>
            <span className="table-header-cell">TASKS</span>
            <span className="table-header-cell">PROGRESS</span>
            <span className="table-header-cell">ACTIONS</span>
          </div>

          {projects.map((project) => (
            <div key={project.id} className="table-row">
              <div className="table-cell">
                <div className="project-name">
                  <div
                    className="project-icon"
                    style={{ backgroundColor: getProgressColor(project.status) }}
                  />
                  <span className="project-name-text">{project.name}</span>
                </div>
              </div>
              <div className="table-cell">
                <span className={`status-badge status-${project.status.replace('_', '-')}`}>
                  {STATUS_LABELS[project.status]}
                </span>
              </div>
              <div className="table-cell">
                <span className={`date-text ${isOverdue(project.due_date, project.status) ? 'overdue' : ''}`}>
                  {formatDate(project.due_date)}
                </span>
              </div>
              <div className="table-cell">
                <div className="avatar-group">
                  {project.members.slice(0, 3).map((member) => (
                    <div
                      key={member.id}
                      className="avatar"
                      style={{ backgroundColor: member.avatar_color || '#6366F1' }}
                      title={member.full_name}
                    >
                      {member.initials}
                    </div>
                  ))}
                  {project.members.length > 3 && (
                    <span className="avatar-overflow">+{project.members.length - 3}</span>
                  )}
                </div>
              </div>
              <div className="table-cell">
                <span className="tasks-count">{project.tasks_completed} / {project.tasks_total}</span>
              </div>
              <div className="table-cell">
                <div className="progress-cell">
                  <div className="progress-bar">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${project.progress}%`,
                        backgroundColor: getProgressColor(project.status),
                      }}
                    />
                  </div>
                  <span className="progress-text">{project.progress}%</span>
                </div>
              </div>
              <div className="table-cell">
                <div className="actions-cell">
                  <button
                    className="action-link action-edit"
                    onClick={() => navigate(`/projects/${project.id}/edit`)}
                  >
                    Edit
                  </button>
                  <button
                    className="action-link action-delete"
                    onClick={() => setDeleteModal({ isOpen: true, project })}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}

          <div className="add-row" onClick={() => navigate('/projects/new')}>
            <span className="add-row-text">+ Add a project</span>
          </div>
        </div>
      )}

      {stats && (
        <div className="stats-footer">
          <div className="stat-item">
            <span className="stat-label">Total projects</span>
            <span className="stat-value total">{stats.total}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">On track</span>
            <span className="stat-value on-track">{stats.on_track}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">At risk</span>
            <span className="stat-value at-risk">{stats.at_risk}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Planning</span>
            <span className="stat-value planning">{stats.planning}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Overdue</span>
            <span className="stat-value overdue">{stats.overdue}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Total tasks</span>
            <span className="stat-value primary">{stats.total_tasks}</span>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={deleteModal.isOpen}
        title="Delete project?"
        message={`Are you sure you want to delete "${deleteModal.project?.name}"? This will permanently remove all tasks and data.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteModal({ isOpen: false, project: null })}
      />
    </div>
  );
}
