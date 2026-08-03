import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_stats();
        setStats(data);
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
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="card stat-card" onClick={() => navigate('/modules')}>
          <div className="stat-label">Total Modules</div>
          <div className="stat-value primary">{stats.total_modules}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/modules?status=completed')}>
          <div className="stat-label">Completed</div>
          <div className="stat-value success">{stats.completed_modules}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/modules?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value primary">{stats.in_progress_modules}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/modules?status=blocked')}>
          <div className="stat-label">Blocked</div>
          <div className="stat-value error">{stats.blocked_modules}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="card stat-card">
          <div className="stat-label">Overall Progress</div>
          <div className="stat-value primary">{stats.overall_progress_percent.toFixed(1)}%</div>
          <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
            <div className="progress-fill" style={{ width: `${stats.overall_progress_percent}%` }} />
          </div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Components Migrated</div>
          <div className="stat-value">{stats.migrated_components} / {stats.total_components}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Avg Coverage</div>
          <div className="stat-value success">{stats.average_coverage_percent.toFixed(1)}%</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Lighthouse Score</div>
          <div className="stat-value primary">{stats.latest_lighthouse_score ?? '-'}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="card stat-card" onClick={() => navigate('/incidents?status=open')}>
          <div className="stat-label">Open Incidents</div>
          <div className="stat-value warning">{stats.open_incidents}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/incidents?severity=p0')}>
          <div className="stat-label">P0 Incidents</div>
          <div className="stat-value error">{stats.p0_incidents}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/incidents?severity=p1')}>
          <div className="stat-label">P1 Incidents</div>
          <div className="stat-value warning">{stats.p1_incidents}</div>
        </div>
      </div>
    </div>
  );
}