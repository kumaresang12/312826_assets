import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { ProjectWithDetails, ProjectStats } from '../types';
import { getProjects, getProjectStats, deleteProject } from '../api-client';

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getStatusLabel(status: string): string {
  switch (status) {
    case 'on_track': return 'On track';
    case 'at_risk': return 'At risk';
    case 'planning': return 'Planning';
    case 'overdue': return 'Overdue';
    default: return status;
  }
}

function getProgressColor(project: ProjectWithDetails): string {
  switch (project.status) {
    case 'on_track': return '#10B981';
    case 'at_risk': return '#F472B6';
    case 'planning': return '#FBBF24';
    case 'overdue': return '#EF4444';
    default: return '#6366F1';
  }
}

export default function ProjectsList() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectWithDetails[]>([]);
  const [stats, setStats] = useState<ProjectStats | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteModal, setDeleteModal] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadProjects();
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  async function loadData() {
    try {
      const [projectsData, statsData] = await Promise.all([
        getProjects(),
        getProjectStats()
      ]);
      setProjects(projectsData);
      setStats(statsData);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  }

  async function loadProjects() {
    try {
      const projectsData = await getProjects(search || undefined);
      setProjects(projectsData);
    } catch (error) {
      console.error('Failed to load projects:', error);
    }
  }

  async function handleDelete(projectId: string) {
    try {
      await deleteProject(projectId);
      setDeleteModal(null);
      loadData();
    } catch (error) {
      console.error('Failed to delete project:', error);
    }
  }

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <div className="page-header-actions">
          <div className="search-input">
            <span className="icon">🔍</span>
            <input
              type="text"
              placeholder="Search projects…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Link to="/projects/new" className="btn btn-primary">
            + New project
          </Link>
        </div>
      </div>

      {/* Table */}
      <div style={{ padding: '0' }}>
        {/* Table Header */}
        <div className="table-header" style={{ 
          display: 'grid', 
          gridTemplateColumns: '280px 100px 120px 120px 80px 140px 120px',
          background: '#F9FAFB'
        }}>
          <div className="table-header-cell">NAME</div>
          <div className="table-header-cell">STATUS</div>
          <div className="table-header-cell">DUE DATE</div>
          <div className="table-header-cell">MEMBERS</div>
          <div className="table-header-cell">TASKS</div>
          <div className="table-header-cell">PROGRESS</div>
          <div className="table-header-cell">ACTIONS</div>
        </div>

        {/* Table Body */}
        <div style={{ background: 'white' }}>
          {projects.length === 0 ? (
            <div className="empty-state">No projects found</div>
          ) : (
            projects.map((project) => (
              <div 
                key={project.id} 
                className="table-row"
                style={{ 
                  display: 'grid', 
                  gridTemplateColumns: '280px 100px 120px 120px 80px 140px 120px',
                  alignItems: 'center'
                }}
              >
                {/* Name */}
                <div className="table-cell" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div 
                    className="project-color-dot" 
                    style={{ background: getProgressColor(project) }}
                  />
                  <span style={{ color: '#111827' }}>{project.name}</span>
                </div>

                {/* Status */}
                <div className="table-cell">
                  <span className={`status-badge ${project.status}`}>
                    {getStatusLabel(project.status)}
                  </span>
                </div>

                {/* Due Date */}
                <div className="table-cell" style={{ 
                  color: project.status === 'overdue' || project.status === 'at_risk' ? '#EF4444' : '#374151',
                  fontSize: '12px'
                }}>
                  {formatDate(project.due_date)}
                </div>

                {/* Members */}
                <div className="table-cell">
                  <div className="avatar-group">
                    {project.members.slice(0, 3).map((member) => (
                      <div 
                        key={member.id}
                        className="avatar avatar-sm"
                        style={{ background: member.avatar_color }}
                        title={member.full_name}
                      >
                        {member.initials}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Tasks */}
                <div className="table-cell" style={{ color: '#6B7280', fontSize: '12px' }}>
                  {project.completed_tasks} / {project.total_tasks}
                </div>

                {/* Progress */}
                <div className="table-cell">
                  <div className="progress-bar">
                    <div className="progress-track">
                      <div 
                        className="progress-fill" 
                        style={{ 
                          width: `${project.progress}%`,
                          background: getProgressColor(project)
                        }}
                      />
                    </div>
                    <span className="progress-label">{project.progress}%</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="table-cell" style={{ display: 'flex', gap: '16px' }}>
                  <span 
                    className="action-link edit"
                    onClick={() => navigate(`/projects/${project.id}/edit`)}
                  >
                    Edit
                  </span>
                  <span 
                    className="action-link delete"
                    onClick={() => setDeleteModal(project.id)}
                  >
                    Delete
                  </span>
                </div>
              </div>
            ))
          )}

          {/* Add Row */}
          <div 
            className="add-row"
            onClick={() => navigate('/projects/new')}
          >
            + Add a project
          </div>
        </div>

        {/* Footer Stats */}
        {stats && (
          <div className="footer-stats">
            <div className="footer-stat">
              <span className="footer-stat-label">Total projects</span>
              <span className="footer-stat-value">{stats.total_projects}</span>
            </div>
            <div className="footer-stat-divider" />
            <div className="footer-stat">
              <span className="footer-stat-label">On track</span>
              <span className="footer-stat-value success">{stats.on_track}</span>
            </div>
            <div className="footer-stat-divider" />
            <div className="footer-stat">
              <span className="footer-stat-label">At risk</span>
              <span className="footer-stat-value warning">{stats.at_risk}</span>
            </div>
            <div className="footer-stat-divider" />
            <div className="footer-stat">
              <span className="footer-stat-label">Planning</span>
              <span className="footer-stat-value muted">{stats.planning}</span>
            </div>
            <div className="footer-stat-divider" />
            <div className="footer-stat">
              <span className="footer-stat-label">Overdue</span>
              <span className="footer-stat-value error">{stats.overdue}</span>
            </div>
            <div className="footer-stat-divider" />
            <div className="footer-stat">
              <span className="footer-stat-label">Total tasks</span>
              <span className="footer-stat-value primary">{stats.total_tasks}</span>
            </div>
          </div>
        )}
      </div>

      {/* Delete Modal */}
      {deleteModal && (
        <div className="modal-overlay" onClick={() => setDeleteModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">Delete Project</h3>
            <p className="modal-message">
              Are you sure you want to delete this project? This action cannot be undone and will permanently remove all tasks and data.
            </p>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setDeleteModal(null)}>
                Cancel
              </button>
              <button className="btn btn-danger" onClick={() => handleDelete(deleteModal)}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
