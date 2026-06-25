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
  const today = new Date().toISOString().split('T')[0];
  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="card stat-card" onClick={() => navigate('/users')}>
          <div className="stat-label">Total Users</div>
          <div className="stat-value">{stats.total_users}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/users?status=active')}>
          <div className="stat-label">Active Users</div>
          <div className="stat-value" style={{ color: 'var(--color-success)' }}>{stats.active_users}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/users?status=inactive')}>
          <div className="stat-label">Inactive Users</div>
          <div className="stat-value" style={{ color: 'var(--color-text-muted)' }}>{stats.inactive_users}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/users?status=suspended')}>
          <div className="stat-label">Suspended Users</div>
          <div className="stat-value" style={{ color: 'var(--color-danger)' }}>{stats.suspended_users}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/configurations')}>
          <div className="stat-label">Total Configurations</div>
          <div className="stat-value">{stats.total_configurations}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate(`/audit-logs?action=login&date_from=${today}`)}>
          <div className="stat-label">Recent Logins Today</div>
          <div className="stat-value" style={{ color: 'var(--color-purple)' }}>{stats.recent_logins_today}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate(`/audit-logs?date_from=${today}`)}>
          <div className="stat-label">Audit Logs Today</div>
          <div className="stat-value" style={{ color: 'var(--color-primary)' }}>{stats.audit_logs_today}</div>
        </div>
      </div>
    </div>
  );
}