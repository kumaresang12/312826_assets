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

  const formatCurrency = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/claims')}>
          <div className="stat-value">{stats.total_claims}</div>
          <div className="stat-label">Total Claims</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/claims?status=submitted')}>
          <div className="stat-value">{stats.pending_claims}</div>
          <div className="stat-label">Pending Claims</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/claims?status=approved')}>
          <div className="stat-value">{stats.approved_claims}</div>
          <div className="stat-label">Approved Claims</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/claims?status=rejected')}>
          <div className="stat-value">{stats.rejected_claims}</div>
          <div className="stat-label">Rejected Claims</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/policyholders')}>
          <div className="stat-value">{stats.total_policyholders}</div>
          <div className="stat-label">Total Policyholders</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/approvals?status=pending')}>
          <div className="stat-value">{stats.pending_approvals}</div>
          <div className="stat-label">Pending Approvals</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{formatCurrency(stats.total_amount_claimed)}</div>
          <div className="stat-label">Total Amount Claimed</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{formatCurrency(stats.total_amount_approved)}</div>
          <div className="stat-label">Total Amount Approved</div>
        </div>
      </div>
    </div>
  );
}