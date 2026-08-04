import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const loadStats = async () => {
      try {
        const data = await get_dashboard_stats();
        setStats(data);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, []);

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">Error: {error}</div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Service request overview and statistics</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/requests')}>
          <div className="stat-value">{stats.total_requests}</div>
          <div className="stat-label">Total Requests</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/requests?status=open')}>
          <div className="stat-value">{stats.open_requests}</div>
          <div className="stat-label">Open Requests</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/requests')}>
          <div className="stat-value">{stats.overdue_requests}</div>
          <div className="stat-label">Overdue Requests</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{stats.resolved_today}</div>
          <div className="stat-label">Resolved Today</div>
        </div>

        {stats.avg_resolution_time && (
          <div className="stat-card">
            <div className="stat-value">{stats.avg_resolution_time.toFixed(1)}h</div>
            <div className="stat-label">Avg Resolution Time</div>
          </div>
        )}

        {stats.sla_compliance && (
          <div className="stat-card">
            <div className="stat-value">{(stats.sla_compliance * 100).toFixed(1)}%</div>
            <div className="stat-label">SLA Compliance</div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Quick Actions</h2>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-primary" onClick={() => navigate('/requests')}>
            View All Requests
          </button>
          <button className="btn btn-secondary" onClick={() => navigate('/categories')}>
            Manage Categories
          </button>
          <button className="btn btn-secondary" onClick={() => navigate('/users')}>
            Manage Users
          </button>
        </div>
      </div>
    </div>
  );
}