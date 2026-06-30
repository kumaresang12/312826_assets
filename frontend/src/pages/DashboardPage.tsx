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
        setLoading(true);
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
  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading dashboard...</div>;
  }
  if (error) {
    return <div className="error-message">{error}</div>;
  }
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{stats.total_services}</div>
          <div className="stat-label">Total Services</div>
        </div>
        <div className="stat-card success">
          <div className="stat-value">{stats.running_services}</div>
          <div className="stat-label">Running Services</div>
        </div>
        <div className="stat-card success">
          <div className="stat-value">{stats.healthy_services}</div>
          <div className="stat-label">Healthy Services</div>
        </div>
        <div className="stat-card danger">
          <div className="stat-value">{stats.unhealthy_services}</div>
          <div className="stat-label">Unhealthy Services</div>
        </div>
        <div className="stat-card primary">
          <div className="stat-value">{stats.total_deployments_today}</div>
          <div className="stat-label">Deployments Today</div>
        </div>
        <div className="stat-card danger">
          <div className="stat-value">{stats.failed_deployments_today}</div>
          <div className="stat-label">Failed Today</div>
        </div>
        <div className="stat-card warning">
          <div className="stat-value">{stats.active_canary_deployments}</div>
          <div className="stat-label">Active Canary</div>
        </div>
      </div>
      <div className="quick-links">
        <button className="btn btn-secondary" onClick={() => navigate('/services')}>
          View Services →
        </button>
        <button className="btn btn-secondary" onClick={() => navigate('/deployments')}>
          View Deployments →
        </button>
      </div>
    </div>
  );
}