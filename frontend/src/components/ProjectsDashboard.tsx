/**
 * Projects Dashboard - Main listing screen
 */
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { getProjects, getProjectStats, deleteProject } from '../api-client';
import type { ProjectWithDetails, ProjectStats, ProjectStatus } from '../types';

// Map status to CSS class
function getStatusClass(status: ProjectStatus): string {
  switch (status) {
    case 'On track': return 'on-track';
    case 'At risk': return 'at-risk';
    case 'Planning': return 'planning';
    case 'Overdue': return 'overdue';
    default: return '';
  }
}

// Get progress bar color based on project status/context
function getProgressColor(status: ProjectStatus): string {
  switch (status) {
    case 'On track': return '#6366F1';
    case 'At risk': return '#F472B6';
    case 'Planning': return '#FBBF24';
    case 'Overdue': return '#EF4444';
    default: return '#6366F1';
  }
}

// Format date for display
function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// Check if date is overdue or at risk
function isDateOverdue(status: ProjectStatus): boolean {
  return status === 'Overdue' || status === 'At risk';
}

// Project icon colors (matching Figma)
const PROJECT_COLORS: Record<string, string> = {
  'Website Redesign Q3': '#6366F1',
  'Mobile App v2': '#F472B6',
  'Q3 Marketing Campaign': '#34D399',
  'Brand Refresh': '#FBBF24',
  'API Integration v3': '#60A5FA',
  'Customer Portal Redesign': '#A78BFA',
  'Data Analytics Dashboard': '#F97316',
  'Onboarding Revamp': '#10B981',
  'Security Audit 2026': '#EF4444',
  'Internal Tools Platform': '#8B5CF6',
};

function getProjectColor(name: string): string {
  return PROJECT_COLORS[name] || '#6366F1';
}

export function ProjectsDashboard() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectWithDetails[]>([]);
  const [stats, setStats] = useState<ProjectStats | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [projectsData, statsData] = await Promise.all([
        getProjects(searchQuery || undefined),
        getProjectStats(),
      ]);
      setProjects(projectsData);
      setStats(statsData);
    } catch (error) {
      console.error('Failed to fetch projects:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [searchQuery]);

  const handleDelete = async (id: string, name: string) => {
    if (window.confirm(`Are you sure you want to delete "${name}"? This will permanently remove all tasks and data.`)) {
      try {
        await deleteProject(id);
        fetchData();
      } catch (error) {
        console.error('Failed to delete project:', error);
      }
    }
  };

  const handleAddProject = () => {
    navigate('/projects/new');
  };

  return (
    <div className="main-content">
      <header className="page-header">
        <h1 className="page-title">Projects</h1>
        <div className="page-header-actions">
          <div className="search-input-wrapper">
            <Search size={12} className="search-icon" style={{ color: '#9CA3AF' }} />
            <input
              type="text"
              className="search-input"
              placeholder="🔍 Search projects…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Link to="/projects/new" className="btn btn-primary">
            + New project
          </Link>
        </div>
      </header>

      {loading ? (
        <div className="loading">Loading...</div>
      ) : (
        <>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '280px', paddingLeft: '24px' }}>NAME</th>
                  <th style={{ width: '100px' }}>STATUS</th>
                  <th style={{ width: '120px' }}>DUE DATE</th>
                  <th style={{ width: '120px' }}>MEMBERS</th>
                  <th style={{ width: '80px' }}>TASKS</th>
                  <th style={{ width: '160px' }}>PROGRESS</th>
                  <th style={{ width: '120px' }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => (
                  <tr key={project.id}>
                    <td style={{ paddingLeft: '24px' }}>
                      <div className="cell-name">
                        <div
                          className="project-icon"
                          style={{ backgroundColor: getProjectColor(project.name) }}
                        />
                        <span>{project.name}</span>
                      </div>
                    </td>
                    <td>
                      <span className={`status-badge ${getStatusClass(project.status)}`}>
                        {project.status}
                      </span>
                    </td>
                    <td>
                      <span className={`cell-date ${isDateOverdue(project.status) ? 'overdue' : ''}`}>
                        {formatDate(project.dueDate)}
                      </span>
                    </td>
                    <td>
                      <div className="cell-members">
                        {project.members.slice(0, 3).map((member, idx) => (
                          <div
                            key={member.id}
                            className="avatar avatar-xs"
                            style={{ backgroundColor: member.avatarColor, zIndex: 10 - idx }}
                            title={member.fullName}
                          >
                            {member.initials}
                          </div>
                        ))}
                        {project.members.length > 3 && (
                          <span className="overflow">+{project.members.length - 3}</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className="cell-tasks">
                        {project.completedTasks} / {project.totalTasks}
                      </span>
                    </td>
                    <td>
                      <div className="cell-progress">
                        <div className="progress-bar">
                          <div
                            className="progress-bar-fill"
                            style={{
                              width: `${project.progressPercent}%`,
                              backgroundColor: getProgressColor(project.status),
                            }}
                          />
                        </div>
                        <span className="progress-percent">{project.progressPercent}%</span>
                      </div>
                    </td>
                    <td>
                      <div className="cell-actions">
                        <Link to={`/projects/${project.id}/edit`} className="action-link edit">
                          Edit
                        </Link>
                        <button
                          className="action-link delete"
                          onClick={() => handleDelete(project.id, project.name)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                <tr className="table-add-row" onClick={handleAddProject}>
                  <td colSpan={7}>+ Add a project</td>
                </tr>
              </tbody>
            </table>
          </div>

          {stats && (
            <footer className="table-footer">
              <div className="stat-item" style={{ paddingLeft: '24px' }}>
                <span className="stat-label">Total projects</span>
                <span className="stat-value">{stats.total}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">On track</span>
                <span className="stat-value on-track">{stats.onTrack}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">At risk</span>
                <span className="stat-value at-risk">{stats.atRisk}</span>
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
                <span className="stat-value primary">{stats.totalTasks}</span>
              </div>
            </footer>
          )}
        </>
      )}
    </div>
  );
}
