import { useState, useEffect } from 'react';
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
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card no-click">
          <div className="stat-value">{stats.total_components}</div>
          <div className="stat-label">Total Components</div>
        </div>
        <div className="stat-card pending" onClick={() => navigate('/components?status=pending')}>
          <div className="stat-value">{stats.pending_count}</div>
          <div className="stat-label">Pending</div>
        </div>
        <div className="stat-card in-progress" onClick={() => navigate('/components?status=in_progress')}>
          <div className="stat-value">{stats.in_progress_count}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="stat-card completed" onClick={() => navigate('/components?status=completed')}>
          <div className="stat-value">{stats.completed_count}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="stat-card blocked" onClick={() => navigate('/components?status=blocked')}>
          <div className="stat-value">{stats.blocked_count}</div>
          <div className="stat-label">Blocked</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card no-click">
          <div className="stat-value">{stats.completion_percentage.toFixed(1)}%</div>
          <div className="stat-label">Completion Rate</div>
        </div>
        <div className="stat-card no-click">
          <div className="stat-value">{stats.total_estimated_hours.toFixed(0)}h</div>
          <div className="stat-label">Estimated Hours</div>
        </div>
        <div className="stat-card no-click">
          <div className="stat-value">{stats.total_actual_hours.toFixed(0)}h</div>
          <div className="stat-label">Actual Hours</div>
        </div>
        <div className="stat-card no-click">
          <div className="stat-value">{stats.active_developers}</div>
          <div className="stat-label">Active Developers</div>
        </div>
      </div>
    </div>
  );
}