import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';
function formatCurrency(val: number): string {
  return '$' + val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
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
  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading dashboard...</div>;
  }
  if (error) {
    return <div className="error">{error}</div>;
  }
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/claims')}>
          <div className="stat-label">Total Claims</div>
          <div className="stat-value primary">{stats.total_claims}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/claims?status=submitted')}>
          <div className="stat-label">Submitted</div>
          <div className="stat-value">{stats.claims_submitted}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/claims?status=under_review')}>
          <div className="stat-label">Under Review</div>
          <div className="stat-value warning">{stats.claims_under_review}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/claims?status=approved')}>
          <div className="stat-label">Approved</div>
          <div className="stat-value success">{stats.claims_approved}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/claims?status=denied')}>
          <div className="stat-label">Denied</div>
          <div className="stat-value danger">{stats.claims_denied}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/claims?status=paid')}>
          <div className="stat-label">Paid</div>
          <div className="stat-value purple">{stats.claims_paid}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/claims')}>
          <div className="stat-label">Overdue Claims</div>
          <div className="stat-value danger">{stats.overdue_claims}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending Payments</div>
          <div className="stat-value warning">{stats.pending_payments}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Claim Amount</div>
          <div className="stat-value">{formatCurrency(stats.total_claim_amount)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Approved Amount</div>
          <div className="stat-value success">{formatCurrency(stats.total_approved_amount)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Paid Amount</div>
          <div className="stat-value purple">{formatCurrency(stats.total_paid_amount)}</div>
        </div>
      </div>
    </div>
  );
}