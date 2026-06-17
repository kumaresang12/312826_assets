import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_recent_claims, get_pending_approvals } from '../api-client';
import type { DashboardStats, ClaimResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentClaims, setRecentClaims] = useState<ClaimResponse[]>([]);
  const [pendingApprovals, setPendingApprovals] = useState<ClaimResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [s, r, p] = await Promise.all([
          get_dashboard_stats(),
          get_recent_claims(5),
          get_pending_approvals(5),
        ]);
        setStats(s);
        setRecentClaims(r);
        setPendingApprovals(p);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  const formatCurrency = (val: number) => `$${val.toFixed(2)}`;
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = {
      submitted: 'pill-blue', in_review: 'pill-yellow', pending_approval: 'pill-orange',
      approved: 'pill-green', denied: 'pill-red', paid: 'pill-purple', appealed: 'pill-cyan',
    };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Claims</div>
          <div className="stat-value">{stats.total_claims}</div>
        </div>
        <div className="stat-card clickable" onClick={() => navigate('/claims?status=in_review')}>
          <div className="stat-label">Claims in Review</div>
          <div className="stat-value">{stats.claims_in_review}</div>
        </div>
        <div className="stat-card clickable" onClick={() => navigate('/claims?status=pending_approval')}>
          <div className="stat-label">Pending Approvals</div>
          <div className="stat-value">{stats.pending_approvals}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Paid This Month</div>
          <div className="stat-value">{stats.claims_paid_this_month}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Paid Amount</div>
          <div className="stat-value">{formatCurrency(stats.total_paid_amount)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Processing Days</div>
          <div className="stat-value">{stats.average_processing_days.toFixed(1)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Approval Rate</div>
          <div className="stat-value">{(stats.approval_rate * 100).toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Policyholders</div>
          <div className="stat-value">{stats.active_policyholders}</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="card">
          <h2 style={{ marginBottom: '1rem', fontSize: '1.125rem' }}>Recent Claims</h2>
          <div className="recent-list">
            {recentClaims.length === 0 ? (
              <div className="empty-state">No recent claims</div>
            ) : (
              recentClaims.map(c => (
                <div key={c.id} className="recent-item" onClick={() => navigate(`/claims/${c.id}`)}>
                  <div className="recent-info">
                    <span className="recent-title">{c.claim_number}</span>
                    <span className="recent-subtitle">{c.policyholder_name} • {formatCurrency(c.claim_amount)}</span>
                  </div>
                  {getStatusPill(c.status)}
                </div>
              ))
            )}
          </div>
        </div>
        <div className="card">
          <h2 style={{ marginBottom: '1rem', fontSize: '1.125rem' }}>Pending Approvals</h2>
          <div className="recent-list">
            {pendingApprovals.length === 0 ? (
              <div className="empty-state">No pending approvals</div>
            ) : (
              pendingApprovals.map(c => (
                <div key={c.id} className="recent-item" onClick={() => navigate(`/claims/${c.id}`)}>
                  <div className="recent-info">
                    <span className="recent-title">{c.claim_number}</span>
                    <span className="recent-subtitle">{c.policyholder_name} • {formatCurrency(c.claim_amount)}</span>
                  </div>
                  {getStatusPill(c.status)}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}