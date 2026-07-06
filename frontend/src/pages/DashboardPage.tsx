import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';

function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = async () => {
    try {
      setLoading(true);
      const data = await get_dashboard_stats();
      setStats(data);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  if (error) {
    return <div className="error">Error loading dashboard: {error}</div>;
  }

  if (!stats) {
    return <div className="empty-state">No statistics available</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary btn-icon" onClick={loadStats}>
          ↻
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/projects')}>
          <h3>Total Projects</h3>
          <div className="value">{stats.total_projects}</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/projects?status=active')}>
          <h3>Active Projects</h3>
          <div className="value">{stats.active_projects}</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/admin/users')}>
          <h3>Total Users</h3>
          <div className="value">{stats.total_users}</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/reports/deployments')}>
          <h3>Recent Deployments</h3>
          <div className="value">{stats.recent_deployments}</div>
        </div>

        <div className="stat-card">
          <h3>Success Rate</h3>
          <div className="value">{Math.round(stats.success_rate * 100)}%</div>
        </div>
      </div>
    </div>
  );
}

export default DashboardPage;