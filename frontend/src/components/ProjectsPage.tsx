import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import type { ProjectWithDetails, DashboardStats } from '../types';
import { listProjects, deleteProject, getDashboardStats } from '../api-client';

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getStatusBadgeClass(status: string): string {
  switch (status) {
    case 'on_track': return 'status-on-track';
    case 'at_risk': return 'status-at-risk';
    case 'overdue': return 'status-overdue';
    case 'planning': return 'status-planning';
    default: return 'status-planning';
  }
}

function getStatusLabel(status: string): string {
  switch (status) {
    case 'on_track': return 'On track';
    case 'at_risk': return 'At risk';
    case 'overdue': return 'Overdue';
    case 'planning': return 'Planning';
    default: return status;
  }
}

function getProgressColor(status: string): string {
  switch (status) {
    case 'on_track': return '#34D399';
    case 'at_risk': return '#F472B6';
    case 'overdue': return '#EF4444';
    case 'planning': return '#FBBF24';
    default: return '#6366F1';
  }
}

function isOverdueDate(dateStr: string | null, status: string): boolean {
  if (!dateStr || status === 'overdue') return status === 'overdue' || status === 'at_risk';
  const dueDate = new Date(dateStr);
  const today = new Date();
  return dueDate < today;
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectWithDetails[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [projectsRes, statsRes] = await Promise.all([
        listProjects({ page_size: 50 }),
        getDashboardStats()
      ]);
      setProjects(projectsRes.items);
      setStats(statsRes);
    } catch (err) {
      console.error('Failed to fetch projects:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleDelete = async (projectId: string) => {
    if (!confirm('Are you sure you want to delete this project? This action cannot be undone.')) {
      return;
    }
    try {
      await deleteProject(projectId);
      fetchData();
    } catch (err) {
      console.error('Failed to delete project:', err);
      alert('Failed to delete project');
    }
  };

  if (loading) {
    return <div className="table-container" style={{ padding: 40, textAlign: 'center' }}>Loading...</div>;
  }

  return (
    <div className="table-content">
      <div className="table-header">
        <div className="table-header-cell col-name">NAME</div>
        <div className="table-header-cell col-status">STATUS</div>
        <div className="table-header-cell col-due-date">DUE DATE</div>
        <div className="table-header-cell col-members">MEMBERS</div>
        <div className="table-header-cell col-tasks">TASKS</div>
        <div className="table-header-cell col-progress">PROGRESS</div>
        <div className="table-header-cell col-actions">ACTIONS</div>
      </div>
      
      <div className="table-body">
        {projects.map((project) => (
          <div key={project.id} className="table-row">
            <div className="table-cell col-name">
              <div
                className="project-indicator"
                style={{ backgroundColor: getProgressColor(project.status) }}
              />
              <span className="project-name">{project.name}</span>
            </div>
            
            <div className="table-cell col-status">
              <span className={`status-badge ${getStatusBadgeClass(project.status)}`}>
                {getStatusLabel(project.status)}
              </span>
            </div>
            
            <div className="table-cell col-due-date">
              <span className={`due-date ${isOverdueDate(project.due_date, project.status) ? 'overdue' : ''}`}>
                {formatDate(project.due_date)}
              </span>
            </div>
            
            <div className="table-cell col-members">
              <div className="avatar-group">
                {project.members.slice(0, 3).map((member) => (
                  <div
                    key={member.id}
                    className="avatar"
                    style={{ backgroundColor: member.avatar_color }}
                    title={member.full_name}
                  >
                    {member.initials}
                  </div>
                ))}
                {project.members.length > 3 && (
                  <span className="overflow-count">+{project.members.length - 3}</span>
                )}
              </div>
            </div>
            
            <div className="table-cell col-tasks">
              <span className="tasks-count">{project.completed_tasks} / {project.total_tasks}</span>
            </div>
            
            <div className="table-cell col-progress">
              <div className="progress-container">
                <div className="progress-bar">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${project.progress_percent}%`,
                      backgroundColor: getProgressColor(project.status)
                    }}
                  />
                </div>
                <span className="progress-text">{project.progress_percent}%</span>
              </div>
            </div>
            
            <div className="table-cell col-actions">
              <Link to={`/projects/${project.id}/edit`} className="action-link action-edit">
                Edit
              </Link>
              <button
                className="action-link action-delete"
                onClick={() => handleDelete(project.id)}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
      
      <div className="table-add-row">
        <Link to="/projects/new" className="table-add-link">
          + Add a project
        </Link>
      </div>
      
      {stats && (
        <div className="stats-footer">
          <div className="stat-item">
            <span className="stat-label">Total projects</span>
            <span className="stat-value">{stats.total_projects}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">On track</span>
            <span className="stat-value on-track">{stats.on_track_projects}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">At risk</span>
            <span className="stat-value at-risk">{stats.at_risk_projects}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Planning</span>
            <span className="stat-value planning">{stats.planning_projects}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Overdue</span>
            <span className="stat-value overdue">{stats.overdue_projects}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Total tasks</span>
            <span className="stat-value primary">{stats.total_tasks}</span>
          </div>
        </div>
      )}
    </div>
  );
}

// Export the search component for the header
export function ProjectsSearch({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <input
      type="text"
      className="search-input"
      placeholder="🔍 Search projects…"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
