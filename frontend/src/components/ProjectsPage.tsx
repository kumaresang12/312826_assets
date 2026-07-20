import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ProjectListItem, ProjectStatsResponse } from '../types';
import { listProjects, getProjectStats, deleteProject } from '../api-client';

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    on_track: 'On track',
    at_risk: 'At risk',
    overdue: 'Overdue',
    planning: 'Planning',
    completed: 'Completed',
  };
  return labels[status] || status;
}

function getProgressColor(status: string): string {
  const colors: Record<string, string> = {
    on_track: '#6366F1',
    at_risk: '#F472B6',
    overdue: '#EF4444',
    planning: '#FBBF24',
    completed: '#10B981',
  };
  return colors[status] || '#6366F1';
}

function getProjectColor(name: string): string {
  // Generate consistent color based on project name
  const colors = ['#6366F1', '#F472B6', '#34D399', '#FBBF24', '#60A5FA', '#A78BFA', '#F97316', '#10B981', '#EF4444', '#8B5CF6'];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

export function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectListItem[]>([]);
  const [stats, setStats] = useState<ProjectStatsResponse | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async (searchTerm?: string) => {
    try {
      const [projectsRes, statsRes] = await Promise.all([
        listProjects({ search: searchTerm, page_size: 50 }),
        getProjectStats(),
      ]);
      setProjects(projectsRes.items);
      setStats(statsRes);
    } catch (error) {
      console.error('Failed to fetch projects:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData(search || undefined);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, fetchData]);

  const handleDelete = async (projectId: string, projectName: string) => {
    if (!window.confirm(`Delete "${projectName}" and all its tasks?`)) {
      return;
    }
    try {
      await deleteProject(projectId);
      fetchData(search || undefined);
    } catch (error) {
      console.error('Failed to delete project:', error);
      alert('Failed to delete project');
    }
  };

  const handleEdit = (projectId: string) => {
    navigate(`/projects/${projectId}/edit`);
  };

  const handleNewProject = () => {
    navigate('/projects/new');
  };

  return (
    <>
      <header className="page-header">
        <h1 className="page-title">Projects</h1>
        <div className="header-actions">
          <input
            type="text"
            className="search-input"
            placeholder="🔍 Search projects…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button className="btn btn-primary" onClick={handleNewProject}>
            + New project
          </button>
        </div>
      </header>

      <div className="page-content">
        <div className="table-header">
          <span>NAME</span>
          <span>STATUS</span>
          <span>DUE DATE</span>
          <span>MEMBERS</span>
          <span>TASKS</span>
          <span>PROGRESS</span>
          <span>ACTIONS</span>
        </div>

        {loading ? (
          <div style={{ padding: 24, textAlign: 'center', color: '#6B7280' }}>
            Loading...
          </div>
        ) : projects.length === 0 ? (
          <div style={{ padding: 24, textAlign: 'center', color: '#6B7280' }}>
            No projects found
          </div>
        ) : (
          projects.map((project) => (
            <div key={project.id} className="table-row">
              <div className="project-name-cell">
                <div
                  className="project-color"
                  style={{ backgroundColor: getProjectColor(project.name) }}
                />
                <span className="project-name">{project.name}</span>
              </div>
              
              <div>
                <span className={`status-badge ${project.status}`}>
                  {getStatusLabel(project.status)}
                </span>
              </div>
              
              <div>
                <span className={`due-date ${project.status === 'overdue' || project.status === 'at_risk' ? project.status.replace('_', '-') : ''}`}>
                  {formatDate(project.due_date)}
                </span>
              </div>
              
              <div className="members-cell">
                {project.members.slice(0, 3).map((member) => (
                  <div
                    key={member.id}
                    className="member-avatar"
                    style={{ backgroundColor: member.avatar_color }}
                    title={member.full_name}
                  >
                    {member.initials}
                  </div>
                ))}
                {project.members.length > 3 && (
                  <div
                    className="member-avatar"
                    style={{ backgroundColor: '#6B7280' }}
                  >
                    +{project.members.length - 3}
                  </div>
                )}
              </div>
              
              <div className="tasks-cell">
                {project.tasks_completed} / {project.tasks_total}
              </div>
              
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
              
              <div className="actions-cell">
                <button
                  className="action-link edit"
                  onClick={() => handleEdit(project.id)}
                >
                  Edit
                </button>
                <button
                  className="action-link delete"
                  onClick={() => handleDelete(project.id, project.name)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}

        <div className="add-project-row" onClick={handleNewProject}>
          <span className="add-project-text">+ Add a project</span>
        </div>

        {stats && (
          <div className="stats-footer">
            <div className="stat-item">
              <div className="stat-label">Total projects</div>
              <div className="stat-value">{stats.total_projects}</div>
            </div>
            <div className="stat-item">
              <div className="stat-label">On track</div>
              <div className="stat-value on-track">{stats.on_track}</div>
            </div>
            <div className="stat-item">
              <div className="stat-label">At risk</div>
              <div className="stat-value at-risk">{stats.at_risk}</div>
            </div>
            <div className="stat-item">
              <div className="stat-label">Planning</div>
              <div className="stat-value planning">{stats.planning}</div>
            </div>
            <div className="stat-item">
              <div className="stat-label">Overdue</div>
              <div className="stat-value overdue">{stats.overdue}</div>
            </div>
            <div className="stat-item">
              <div className="stat-label">Total tasks</div>
              <div className="stat-value total-tasks">{stats.total_tasks}</div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}