import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, list_claims } from '../api-client';
import type { DashboardStats, ClaimResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [pendingClaims, setPendingClaims] = useState<ClaimResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [statsData, claimsData] = await Promise.all([
          get_dashboard_stats(),
          list_claims({ status: 'pending_approval', page_size: 5 })
        ]);
        setStats(statsData);
        setPendingClaims(claimsData.items);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  const formatCurrency = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { submitted: 'pill-gray', in_review: 'pill-blue', pending_approval: 'pill-yellow', approved: 'pill-green', denied: 'pill-red', paid: 'pill-purple' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace(/_/g, ' ')}</span>;
  };
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
      <div className="stats-grid">
        <div className="stat-card accent" onClick={() => navigate('/claims')}><div className="stat-value">{stats.total_claims}</div><div className="stat-label">Total Claims</div></div>
        <div className="stat-card warning" onClick={() => navigate('/claims?status=pending_approval')}><div className="stat-value">{stats.claims_pending_approval}</div><div className="stat-label">Pending Approval</div></div>
        <div className="stat-card success" onClick={() => navigate('/claims?status=approved')}><div className="stat-value">{stats.claims_approved}</div><div className="stat-label">Approved</div></div>
        <div className="stat-card error" onClick={() => navigate('/claims?status=denied')}><div className="stat-value">{stats.claims_denied}</div><div className="stat-label">Denied</div></div>
        <div className="stat-card" onClick={() => navigate('/policyholders')}><div className="stat-value">{stats.active_policyholders}</div><div className="stat-label">Active Policyholders</div></div>
        <div className="stat-card" onClick={() => navigate('/payments')}><div className="stat-value">{stats.pending_payments}</div><div className="stat-label">Pending Payments</div></div>
      </div>
      <div className="stats-grid">
        <div className="stat-card"><div className="stat-value amount">{formatCurrency(stats.total_billed_amount)}</div><div className="stat-label">Total Billed</div></div>
        <div className="stat-card"><div className="stat-value amount">{formatCurrency(stats.total_approved_amount)}</div><div className="stat-label">Total Approved</div></div>
        <div className="stat-card"><div className="stat-value amount">{formatCurrency(stats.total_paid_amount)}</div><div className="stat-label">Total Paid</div></div>
      </div>
      <div className="card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Claims Pending Approval</span>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/claims')}>View All Claims</button>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          {pendingClaims.length === 0 ? (
            <div className="empty-state"><p>No claims pending approval</p></div>
          ) : (
            <table>
              <thead>
                <tr><th>Claim #</th><th>Policyholder</th><th>Type</th><th>Amount</th><th>Status</th><th>Submitted</th><th></th></tr>
              </thead>
              <tbody>
                {pendingClaims.map(claim => (
                  <tr key={claim.id}>
                    <td>{claim.claim_number}</td>
                    <td>{claim.policyholder_name}</td>
                    <td><span className={`pill pill-${claim.claim_type === 'inpatient' ? 'blue' : claim.claim_type === 'outpatient' ? 'green' : claim.claim_type === 'pharmacy' ? 'orange' : claim.claim_type === 'dental' ? 'teal' : 'purple'}`}>{claim.claim_type}</span></td>
                    <td className="amount">{formatCurrency(claim.billed_amount)}</td>
                    <td>{getStatusPill(claim.status)}</td>
                    <td>{formatDate(claim.submitted_at)}</td>
                    <td><button className="btn btn-primary btn-sm" onClick={() => navigate(`/claims/${claim.id}`)}>Review</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}