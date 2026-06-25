import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadStats = async () => {
    setLoading(true);
    try {
      const data = await get_dashboard_stats();
      setStats(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadStats(); }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state">Error: {error}</div>;
  if (!stats) return null;
  const progressClass = stats.overall_progress < 25 ? 'low' : stats.overall_progress < 75 ? 'mid' : 'high';
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>🔄 Refresh</button>
      </div>
      <div className="stat-grid">
        <div className="card stat-card" onClick={() => navigate('/modules')}>
          <div className="stat-label">Total Modules</div>
          <div className="stat-value info">{stats.total_modules}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/modules?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value warning">{stats.in_progress_modules}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/modules?status=completed')}>
          <div className="stat-label">Completed</div>
          <div className="stat-value success">{stats.completed_modules}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/modules?status=blocked')}>
          <div className="stat-label">Blocked</div>
          <div className="stat-value error">{stats.blocked_modules}</div>
        </div>
      </div>
      <div className="stat-grid">
        <div className="card stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value info">{stats.total_tasks}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Completed Tasks</div>
          <div className="stat-value success">{stats.completed_tasks}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Overdue Tasks</div>
          <div className="stat-value error">{stats.overdue_tasks}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/team')}>
          <div className="stat-label">Team Members</div>
          <div className="stat-value">{stats.total_team_members}</div>
        </div>
      </div>
      <div className="card" style={{ padding: '1.5rem' }}>
        <div className="stat-label">Overall Progress</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.5rem' }}>
          <div className="progress-bar" style={{ flex: 1 }}>
            <div className={`progress-fill ${progressClass}`} style={{ width: `${stats.overall_progress}%` }} />
          </div>
          <span style={{ fontWeight: 600 }}>{stats.overall_progress}%</span>
        </div>
        <div style={{ display: 'flex', gap: '2rem', marginTop: '1rem' }}>
          <div>
            <span className="stat-label">Estimated Hours: </span>
            <strong>{stats.total_estimated_hours}</strong>
          </div>
          <div>
            <span className="stat-label">Actual Hours: </span>
            <strong>{stats.total_actual_hours}</strong>
          </div>
          <div>
            <span className="stat-label">Available Team: </span>
            <strong>{stats.available_team_members}</strong>
          </div>
        </div>
      </div>
    </div>
  );
}