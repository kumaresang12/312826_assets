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
  const formatCurrency = (value: number) => `$${value.toFixed(2)}`;
  const formatPercent = (value: number) => `${(value * 100).toFixed(1)}%`;
  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading dashboard...</div>;
  }
  if (error) {
    return <div className="card"><div className="card-body" style={{ color: 'var(--danger)' }}>Error: {error}</div></div>;
  }
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card clickable" onClick={() => navigate('/students')}>
          <div className="stat-label">Total Students</div>
          <div className="stat-value">{stats.total_students}</div>
        </div>
        <div className="stat-card clickable" onClick={() => navigate('/students?status=ACTIVE')}>
          <div className="stat-label">Active Students</div>
          <div className="stat-value">{stats.active_students}</div>
        </div>
        <div className="stat-card clickable" onClick={() => navigate('/students?status=PENDING')}>
          <div className="stat-label">Pending Students</div>
          <div className="stat-value">{stats.pending_students}</div>
        </div>
        <div className="stat-card clickable" onClick={() => navigate('/cohorts')}>
          <div className="stat-label">Total Cohorts</div>
          <div className="stat-value">{stats.total_cohorts}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Cohorts</div>
          <div className="stat-value">{stats.active_cohorts}</div>
        </div>
        <div className="stat-card clickable" onClick={() => navigate('/fees?status=OVERDUE')}>
          <div className="stat-label">Overdue Fees</div>
          <div className="stat-value">{stats.overdue_fees_count}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Outstanding Fees</div>
          <div className="stat-value">{formatCurrency(stats.total_fees_outstanding)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Payments Collected</div>
          <div className="stat-value">{formatCurrency(stats.total_payments_collected)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Orientation Rate</div>
          <div className="stat-value">{formatPercent(stats.orientation_completion_rate)}</div>
        </div>
      </div>
    </div>
  );
}