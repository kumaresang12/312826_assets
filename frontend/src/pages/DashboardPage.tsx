import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, list_modules } from '../api-client';
import type { DashboardStats, ModuleResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentModules, setRecentModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [statsData, modulesData] = await Promise.all([
          get_dashboard_stats(),
          list_modules({ page_size: 5, sort_by: 'created_at', order: 'desc' }),
        ]);
        setStats(statsData);
        setRecentModules(modulesData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!stats) return null;
  const getStatusPillClass = (status: string) => {
    const map: Record<string, string> = {
      not_started: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow',
      deployed: 'pill-green', rolled_back: 'pill-red',
    };
    return map[status] || 'pill-gray';
  };
  const getScoreColor = (score: number | null, threshold1: number, threshold2: number) => {
    if (score === null) return '';
    if (score >= threshold1) return 'success';
    if (score >= threshold2) return 'warning';
    return 'error';
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/modules')}>
          <div className="stat-label">Total Modules</div>
          <div className="stat-value">{stats.total_modules}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/modules?status=deployed')}>
          <div className="stat-label">Modules Deployed</div>
          <div className="stat-value success">{stats.modules_deployed}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/modules?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{stats.modules_in_progress}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Overall Progress</div>
          <div className="stat-value">{stats.overall_progress_percent}%</div>
          <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
            <div className="progress-fill blue" style={{ width: `${stats.overall_progress_percent}%` }} />
          </div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{stats.total_tasks}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Tasks Completed</div>
          <div className="stat-value success">{stats.tasks_completed}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=blocked')}>
          <div className="stat-label">Tasks Blocked</div>
          <div className="stat-value error">{stats.tasks_blocked}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Overdue Tasks</div>
          <div className="stat-value error">{stats.overdue_tasks}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Lighthouse Score</div>
          <div className={`stat-value ${getScoreColor(stats.average_lighthouse_score, 90, 50)}`}>
            {stats.average_lighthouse_score !== null ? stats.average_lighthouse_score.toFixed(0) : 'N/A'}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Code Coverage</div>
          <div className={`stat-value ${getScoreColor(stats.average_code_coverage, 80, 50)}`}>
            {stats.average_code_coverage !== null ? `${stats.average_code_coverage.toFixed(0)}%` : 'N/A'}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Team Velocity</div>
          <div className="stat-value">{stats.team_velocity} pts</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/team')}>
          <div className="stat-label">Team Size</div>
          <div className="stat-value">{stats.migration_team_count + stats.bau_team_count}</div>
          <div className="progress-label">Migration: {stats.migration_team_count} | BAU: {stats.bau_team_count}</div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">Recent Modules</div>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Epic</th>
                <th>Status</th>
                <th>Progress</th>
              </tr>
            </thead>
            <tbody>
              {recentModules.map((m) => (
                <tr key={m.id} className="clickable" onClick={() => navigate(`/modules/${m.id}`)}>
                  <td>{m.name}</td>
                  <td><span className="pill pill-indigo">{m.epic}</span></td>
                  <td><span className={`pill ${getStatusPillClass(m.status)}`}>{m.status.replace('_', ' ')}</span></td>
                  <td>
                    <div className="progress-bar" style={{ width: '100px' }}>
                      <div className="progress-fill blue" style={{ width: `${m.progress_percent}%` }} />
                    </div>
                    <div className="progress-label">{m.progress_percent}%</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}