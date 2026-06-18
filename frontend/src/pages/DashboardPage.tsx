import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary, list_projects } from '../api-client';
import type { DashboardSummary, ProjectResponse } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [recentProjects, setRecentProjects] = useState<ProjectResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [summaryData, projectsData] = await Promise.all([
        get_dashboard_summary(),
        list_projects({ page_size: 5, sort_by: 'start_date', order: 'desc' })
      ]);
      setSummary(summaryData);
      setRecentProjects(projectsData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const getPriorityClass = (p: string) => {
    if (p === 'P0') return 'pill-red';
    if (p === 'P1') return 'pill-amber';
    return 'pill-blue';
  };

  const getStatusClass = (s: string) => {
    if (s === 'completed') return 'pill-green';
    if (s === 'in_progress') return 'pill-blue';
    if (s === 'testing') return 'pill-purple';
    if (s === 'on_hold') return 'pill-amber';
    return 'pill-gray';
  };

  const getProgressClass = (p: number) => {
    if (p < 34) return 'red';
    if (p < 67) return 'amber';
    return 'green';
  };

  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading dashboard...</div>;
  }

  if (error) {
    return <div className="error-message">{error}</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadData}>🔄 Refresh</button>
      </div>
      {summary && (
        <div className="stats-grid">
          <div className="stat-card" onClick={() => navigate('/projects')}>
            <div className="stat-icon blue">📁</div>
            <div className="stat-label">Total Projects</div>
            <div className="stat-value">{summary.total_projects}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/projects?status=in_progress')}>
            <div className="stat-icon amber">🚧</div>
            <div className="stat-label">In Progress</div>
            <div className="stat-value">{summary.projects_in_progress}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/projects?status=completed')}>
            <div className="stat-icon green">✅</div>
            <div className="stat-label">Completed</div>
            <div className="stat-value">{summary.projects_completed}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/modules')}>
            <div className="stat-icon purple">🧩</div>
            <div className="stat-label">Total Modules</div>
            <div className="stat-value">{summary.total_modules}</div>
          </div>
        </div>
      )}
      {summary && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Overall Progress</div>
            <div className="stat-value">{summary.overall_progress_percentage}%</div>
            <div className="progress-bar" style={{ marginTop: '0.5rem', width: '100%' }}>
              <div className={`progress-fill ${getProgressClass(summary.overall_progress_percentage)}`} style={{ width: `${summary.overall_progress_percentage}%` }}></div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Avg Test Coverage</div>
            <div className="stat-value">{summary.avg_test_coverage !== null ? `${summary.avg_test_coverage.toFixed(1)}%` : 'N/A'}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Defects</div>
            <div className="stat-value">{summary.total_defects}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Active Team Members</div>
            <div className="stat-value">{summary.active_team_members}</div>
          </div>
        </div>
      )}
      <div className="card">
        <h2 style={{ marginBottom: '1rem', fontSize: '1.125rem', fontWeight: 600 }}>Recent Projects</h2>
        {recentProjects.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-text">No projects yet</div>
            <button className="btn btn-primary" onClick={() => navigate('/projects')}>Add Project</button>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Progress</th>
              </tr>
            </thead>
            <tbody>
              {recentProjects.map(p => (
                <tr key={p.id} className="clickable-row" onClick={() => navigate(`/projects/${p.id}`)}>
                  <td>{p.name}</td>
                  <td><span className={`pill ${getPriorityClass(p.priority)}`}>{p.priority}</span></td>
                  <td><span className={`pill ${getStatusClass(p.status)}`}>{p.status.replace('_', ' ')}</span></td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <div className="progress-bar">
                        <div className={`progress-fill ${getProgressClass(p.progress_percentage)}`} style={{ width: `${p.progress_percentage}%` }}></div>
                      </div>
                      <span style={{ fontSize: '0.875rem' }}>{p.progress_percentage}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}