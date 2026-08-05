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
  useEffect(() => { loadStats(); }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error-msg">{error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/customers')}>
          <div className="stat-label">Total Customers</div>
          <div className="stat-value">{stats.total_customers}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/customers')}>
          <div className="stat-label">Customers Today</div>
          <div className="stat-value">{stats.customers_today}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/partners?status=active')}>
          <div className="stat-label">Active Partners</div>
          <div className="stat-value">{stats.active_partners} / {stats.total_partners}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/customers?verification_status=unverified')}>
          <div className="stat-label">Pending Verification</div>
          <div className="stat-value">{stats.pending_verification_customers}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Fully Verified</div>
          <div className="stat-value">{stats.fully_verified_customers}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Webhooks Today</div>
          <div className="stat-value">{stats.webhooks_delivered_today}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Webhook Failure Rate</div>
          <div className="stat-value">{(stats.webhook_failure_rate * 100).toFixed(1)}%</div>
        </div>
      </div>
    </div>
  );
}