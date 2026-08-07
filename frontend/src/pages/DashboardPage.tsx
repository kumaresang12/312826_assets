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
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;
  const formatCurrency = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-primary" onClick={() => navigate('/travel-requests', { state: { openCreate: true } })}>+ New Request</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/travel-requests')}>
          <div className="stat-label">Total Requests</div>
          <div className="stat-value">{stats.total_requests}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/travel-requests?status=pending_approval')}>
          <div className="stat-label">Pending Requests</div>
          <div className="stat-value" style={{ color: 'var(--color-warning)' }}>{stats.pending_requests}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/approvals?status=pending')}>
          <div className="stat-label">Pending Approvals</div>
          <div className="stat-value" style={{ color: 'var(--color-info)' }}>{stats.pending_approvals}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Approved</div>
          <div className="stat-value" style={{ color: 'var(--color-success)' }}>{stats.approved_requests}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Rejected</div>
          <div className="stat-value" style={{ color: 'var(--color-danger)' }}>{stats.rejected_requests}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Estimated Cost</div>
          <div className="stat-value">{formatCurrency(stats.total_estimated_cost)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Compliance Rate</div>
          <div className="stat-value">{stats.compliant_percentage.toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Processing Days</div>
          <div className="stat-value">{stats.avg_processing_days.toFixed(1)}</div>
        </div>
      </div>
    </div>
  );
}