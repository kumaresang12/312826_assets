import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_recent_projects, get_recent_tasks } from '../api-client';
import type { DashboardStatsResponse, ProjectResponse, TaskWithProjectResponse } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [recentProjects, setRecentProjects] = useState<ProjectResponse[]>([]);
  const [recentTasks, setRecentTasks] = useState<TaskWithProjectResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [statsData, projectsData, tasksData] = await Promise.all([
          get_dashboard_stats(),
          get_recent_projects(5),
          get_recent_tasks(5)
        ]);
        setStats(statsData);
        setRecentProjects(projectsData);
        setRecentTasks(tasksData);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const formatDate = (date: string) => new Date(date).toLocaleDateString();

  if (loading) {
    return (
      <div>
        <div className="stats-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="stat-card">
              <div className="skeleton" style={{ height: '16px', width: '60%', marginBottom: '8px' }} />
              <div className="skeleton" style={{ height: '32px', width: '40%' }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return <div className="card card-body">Error: {error}</div>;
  }

  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card clickable" onClick={() => navigate('/projects')}>
          <div className="stat-label">Total Projects</div>
          <div className="stat-value">{stats?.total_projects ?? 0}</div>
        </div>
        <div className="stat-card clickable" onClick={() => navigate('/projects?status=active')}>
          <div className="stat-label">Active Projects</div>
          <div className="stat-value">{stats?.active_projects ?? 0}</div>
        </div>
        <div className="stat-card clickable" onClick={() => navigate('/projects?status=completed')}>
          <div className="stat-label">Completed Projects</div>
          <div className="stat-value">{stats?.completed_projects ?? 0}</div>
        </div>
        <div className={`stat-card display-only ${(stats?.overdue_tasks ?? 0) > 0 ? 'warning' : ''}`}>
          <div className="stat-label">Overdue Tasks</div>
          <div className="stat-value">{stats?.overdue_tasks ?? 0}</div>
        </div>
      </div>

      <div className="recent-grid">
        <div className="card recent-section">
          <div className="card-header">
            <h3 className="card-title">Recent Projects</h3>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {recentProjects.length === 0 ? (
              <div className="empty-state">
                <p className="empty-text">No projects yet</p>
              </div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Status</th>
                    <th>Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {recentProjects.map((project) => (
                    <tr key={project.id} onClick={() => navigate(`/projects/${project.id}`)}>
                      <td>{project.name}</td>
                      <td>
                        <span className={`badge badge-${project.status}`}>
                          {project.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td>{formatDate(project.updated_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="card recent-section">
          <div className="card-header">
            <h3 className="card-title">Recent Tasks</h3>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {recentTasks.length === 0 ? (
              <div className="empty-state">
                <p className="empty-text">No tasks yet</p>
              </div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Project</th>
                    <th>Status</th>
                    <th>Priority</th>
                  </tr>
                </thead>
                <tbody>
                  {recentTasks.map((task) => (
                    <tr key={task.id} onClick={() => navigate(`/projects/${task.project_id}`)}>
                      <td className={task.is_overdue ? 'overdue-text' : ''}>{task.title}</td>
                      <td>{task.project_name}</td>
                      <td>
                        <span className={`badge badge-${task.status}`}>
                          {task.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td>
                        <span className={`badge badge-${task.priority}`}>{task.priority}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}