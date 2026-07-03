import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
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
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="card stat-card" onClick={() => navigate('/components')}>
          <div className="stat-label">Total Components</div>
          <div className="stat-value primary">{stats.total_components}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/components?migration_status=pending')}>
          <div className="stat-label">Pending</div>
          <div className="stat-value">{stats.pending_count}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/components?migration_status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{stats.in_progress_count}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/components?migration_status=review')}>
          <div className="stat-label">In Review</div>
          <div className="stat-value">{stats.review_count}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/components?migration_status=completed')}>
          <div className="stat-label">Completed</div>
          <div className="stat-value">{stats.completed_count}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/patterns')}>
          <div className="stat-label">Patterns</div>
          <div className="stat-value">{stats.total_patterns}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/developers')}>
          <div className="stat-label">Developers</div>
          <div className="stat-value">{stats.total_developers}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Completion</div>
          <div className="stat-value primary">{stats.completion_percentage.toFixed(1)}%</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="card stat-card">
          <div className="stat-label">Estimated Hours</div>
          <div className="stat-value">{stats.total_estimated_hours.toFixed(1)}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Actual Hours</div>
          <div className="stat-value">{stats.total_actual_hours.toFixed(1)}</div>
        </div>
      </div>
    </div>
  );
}