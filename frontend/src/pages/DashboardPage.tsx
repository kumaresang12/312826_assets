import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
const DashboardPage = () => {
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
  const formatPercent = (val: number) => `${val.toFixed(1)}%`;
  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading dashboard...</div>;
  }
  if (error) {
    return <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p><button className="btn btn-primary" onClick={loadStats}>Retry</button></div>;
  }
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Overview</h2>
        <button className="btn btn-secondary" onClick={loadStats}>
          <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
          Refresh
        </button>
      </div>
      <div className="stats-grid">
        <div className="stat-card no-click">
          <div className="stat-label">Total Customers</div>
          <div className="stat-value">{stats.total_customers}</div>
        </div>
        <div className="stat-card no-click">
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{stats.total_applications}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/loan-applications?status=submitted')}>
          <div className="stat-label">Pending Applications</div>
          <div className="stat-value warning">{stats.pending_applications}</div>
        </div>
        <div className="stat-card no-click">
          <div className="stat-label">Approved Applications</div>
          <div className="stat-value" style={{ color: 'var(--success)' }}>{stats.approved_applications}</div>
        </div>
        <div className="stat-card no-click">
          <div className="stat-label">Rejected Applications</div>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>{stats.rejected_applications}</div>
        </div>
        <div className="stat-card no-click">
          <div className="stat-label">Total Disbursed</div>
          <div className="stat-value currency">{formatCurrency(stats.total_disbursed_amount)}</div>
        </div>
        <div className="stat-card no-click">
          <div className="stat-label">Outstanding Amount</div>
          <div className="stat-value">{formatCurrency(stats.total_outstanding_amount)}</div>
        </div>
        <div className="stat-card no-click">
          <div className="stat-label">Payments Due This Month</div>
          <div className="stat-value">{stats.payments_due_this_month}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/payments?status=failed')}>
          <div className="stat-label">Overdue Payments</div>
          <div className="stat-value danger">{stats.overdue_payments}</div>
        </div>
        <div className="stat-card no-click">
          <div className="stat-label">Collection Rate</div>
          <div className="stat-value">{formatPercent(stats.collection_rate)}</div>
        </div>
      </div>
    </div>
  );
};
export default DashboardPage;