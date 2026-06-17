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

  const formatCurrency = (amount: number) => `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/claims')}>
          <div className="stat-value">{stats.total_claims}</div>
          <div className="stat-label">Total Claims</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/claims?status=pending_approval')}>
          <div className="stat-value">{stats.pending_claims}</div>
          <div className="stat-label">Pending Claims</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/claims?status=in_review')}>
          <div className="stat-value">{stats.in_review_claims}</div>
          <div className="stat-label">In Review</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/claims?status=approved')}>
          <div className="stat-value">{stats.approved_claims}</div>
          <div className="stat-label">Approved Claims</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/settlements')}>
          <div className="stat-value">{stats.total_settlements}</div>
          <div className="stat-label">Total Settlements</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/settlements?status=pending_approval')}>
          <div className="stat-value">{stats.pending_settlements}</div>
          <div className="stat-label">Pending Settlements</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/settlements?status=paid')}>
          <div className="stat-value">{stats.paid_settlements}</div>
          <div className="stat-label">Paid Settlements</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{formatCurrency(stats.total_settlement_amount)}</div>
          <div className="stat-label">Total Settlement Amount</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/assessments?status=pending')}>
          <div className="stat-value">{stats.pending_assessments}</div>
          <div className="stat-label">Pending Assessments</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/policyholders')}>
          <div className="stat-value">{stats.active_policyholders}</div>
          <div className="stat-label">Active Policyholders</div>
        </div>
      </div>
    </div>
  );
}