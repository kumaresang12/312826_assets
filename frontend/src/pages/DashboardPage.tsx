import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_recent_claims } from '../api-client';
import type { DashboardStats, ClaimResponse, ClaimStatus } from '../types';

function formatCurrency(val: number): string {
  return '$' + val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function getStatusPill(status: ClaimStatus): string {
  const map: Record<ClaimStatus, string> = {
    submitted: 'pill-blue', under_review: 'pill-yellow', pending_approval: 'pill-orange',
    approved: 'pill-green', denied: 'pill-red', paid: 'pill-purple'
  };
  return map[status] || 'pill-gray';
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentClaims, setRecentClaims] = useState<ClaimResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [s, c] = await Promise.all([get_dashboard_stats(), get_recent_claims(5)]);
        setStats(s);
        setRecentClaims(c);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/claims')}>
          <div className="stat-label">Total Claims</div>
          <div className="stat-value">{stats.total_claims}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/claims?status=submitted')}>
          <div className="stat-label">Pending Claims</div>
          <div className="stat-value">{stats.pending_claims}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/claims?status=approved')}>
          <div className="stat-label">Approved Claims</div>
          <div className="stat-value">{stats.approved_claims}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/claims?status=denied')}>
          <div className="stat-label">Denied Claims</div>
          <div className="stat-value">{stats.denied_claims}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/approvals?status=pending')}>
          <div className="stat-label">Pending Approvals</div>
          <div className="stat-value">{stats.pending_approvals}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Paid Amount</div>
          <div className="stat-value">{formatCurrency(stats.total_paid_amount)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Processing Days</div>
          <div className="stat-value">{stats.average_processing_days.toFixed(1)}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/policyholders?status=active')}>
          <div className="stat-label">Active Policyholders</div>
          <div className="stat-value">{stats.active_policyholders}</div>
        </div>
      </div>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ fontSize: '1.125rem', fontWeight: 600 }}>Recent Claims</h2>
          <button className="link" onClick={() => navigate('/claims')}>View All Claims →</button>
        </div>
        <div className="recent-list">
          {recentClaims.length === 0 ? (
            <div className="empty-state">No recent claims</div>
          ) : (
            recentClaims.map((claim) => (
              <div key={claim.id} className="recent-item" onClick={() => navigate(`/claims/${claim.id}`)}>
                <div>
                  <div style={{ fontWeight: 500 }}>{claim.claim_number}</div>
                  <div style={{ fontSize: '0.875rem', color: 'var(--gray-500)' }}>{claim.policyholder_name} • {claim.claim_type}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 500 }}>{formatCurrency(claim.billed_amount)}</div>
                  <span className={`pill ${getStatusPill(claim.status)}`}>{claim.status.replace('_', ' ')}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}