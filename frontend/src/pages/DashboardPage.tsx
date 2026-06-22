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
    setError(null);
    try {
      const data = await get_dashboard_stats();
      setStats(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadStats();
  }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p><button className="btn btn-primary" onClick={loadStats}>Retry</button></div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="refresh-btn" onClick={loadStats} title="Refresh">🔄</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/routes')}>
          <div className="stat-label">Total Routes</div>
          <div className="stat-value">{stats.total_routes}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/visits')}>
          <div className="stat-label">Total Visits</div>
          <div className="stat-value">{stats.total_visits}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/visits')}>
          <div className="stat-label">Completed Visits</div>
          <div className="stat-value">{stats.completed_visits}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completion Rate</div>
          <div className="stat-value">{(stats.visit_completion_rate * 100).toFixed(1)}%</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/stores')}>
          <div className="stat-label">Total Stores</div>
          <div className="stat-value">{stats.total_stores}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Time on Site</div>
          <div className="stat-value">{stats.average_time_on_site_minutes?.toFixed(0) ?? 0} min</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Activities</div>
          <div className="stat-value">{stats.total_activities}</div>
        </div>
      </div>
    </div>
  );
}