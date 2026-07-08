import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_projects, get_components, get_team_members } from '../api-client';
import type { ProjectResponse, ComponentResponse, TeamMemberResponse } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState({
    totalProjects: 0,
    inProgressProjects: 0,
    totalComponents: 0,
    completedComponents: 0,
    activeTeamMembers: 0
  });
  const [recentProjects, setRecentProjects] = useState<ProjectResponse[]>([]);
  const [recentComponents, setRecentComponents] = useState<ComponentResponse[]>([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [projectsRes, componentsRes, teamRes] = await Promise.all([
          get_projects({ page_size: 10 }),
          get_components({ page_size: 10 }),
          get_team_members({ is_active: true })
        ]);

        const inProgressProjects = projectsRes.projects.filter(p => p.status === 'in_progress').length;
        const completedComponents = componentsRes.components.filter(c => c.status === 'completed').length;

        setStats({
          totalProjects: projectsRes.total,
          inProgressProjects,
          totalComponents: componentsRes.total,
          completedComponents,
          activeTeamMembers: teamRes.length
        });

        setRecentProjects(projectsRes.projects.slice(0, 5));
        setRecentComponents(componentsRes.components.slice(0, 5));
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div className="card-body">
          <p style={{ color: 'var(--color-danger)' }}>Error: {error}</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/projects')}>
          <div className="stat-number">{stats.totalProjects}</div>
          <div className="stat-label">Total Projects</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/projects?status=in_progress')}>
          <div className="stat-number">{stats.inProgressProjects}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components')}>
          <div className="stat-number">{stats.totalComponents}</div>
          <div className="stat-label">Total Components</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=completed')}>
          <div className="stat-number">{stats.completedComponents}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/team')}>
          <div className="stat-number">{stats.activeTeamMembers}</div>
          <div className="stat-label">Active Team Members</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Projects</h2>
          </div>
          <div className="card-body">
            {recentProjects.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {recentProjects.map(project => (
                  <div
                    key={project.id}
                    onClick={() => navigate(`/projects/${project.id}`)}
                    style={{
                      padding: '0.75rem',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-md)',
                      cursor: 'pointer',
                      transition: 'background 0.2s'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = 'var(--color-light-gray)'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                  >
                    <div style={{ fontWeight: '500', marginBottom: '0.25rem' }}>{project.name}</div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--color-secondary)' }}>
                      <span className={`status-pill status-${project.status}`}>{project.status}</span>
                      <span style={{ marginLeft: '0.5rem' }}>{project.progress_percentage}% complete</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: 'var(--color-secondary)', textAlign: 'center' }}>No projects found</p>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Components</h2>
          </div>
          <div className="card-body">
            {recentComponents.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {recentComponents.map(component => (
                  <div
                    key={component.id}
                    onClick={() => navigate(`/components/${component.id}`)}
                    style={{
                      padding: '0.75rem',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-md)',
                      cursor: 'pointer',
                      transition: 'background 0.2s'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = 'var(--color-light-gray)'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                  >
                    <div style={{ fontWeight: '500', marginBottom: '0.25rem' }}>{component.name}</div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--color-secondary)' }}>
                      <span className={`status-pill status-${component.status}`}>{component.status}</span>
                      <span style={{ marginLeft: '0.5rem' }}>{component.project_name}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: 'var(--color-secondary)', textAlign: 'center' }}>No components found</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}