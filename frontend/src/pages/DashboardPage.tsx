import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_summary();
        setSummary(data);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  const formatCurrency = (val: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error-msg">{error}</div>;
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-label">Total Policyholders</div>
          <div className="stat-value info">{summary.total_policyholders}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Claims</div>
          <div className="stat-value">{summary.total_claims}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Submitted</div>
          <div className="stat-value info">{summary.claims_submitted}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Under Review</div>
          <div className="stat-value warning">{summary.claims_under_review}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Approved</div>
          <div className="stat-value success">{summary.claims_approved}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Rejected</div>
          <div className="stat-value error">{summary.claims_rejected}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Paid</div>
          <div className="stat-value">{summary.claims_paid}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending Payments</div>
          <div className="stat-value warning">{summary.pending_payments}</div>
        </div>
      </div>
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-label">Total Claimed Amount</div>
          <div className="stat-value">{formatCurrency(summary.total_claimed_amount)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Approved Amount</div>
          <div className="stat-value success">{formatCurrency(summary.total_approved_amount)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Paid Amount</div>
          <div className="stat-value info">{formatCurrency(summary.total_paid_amount)}</div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1rem' }}>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-primary" onClick={() => navigate('/policyholders')}>View All Policyholders</button>
          <button className="btn btn-primary" onClick={() => navigate('/claims')}>View All Claims</button>
        </div>
      </div>
    </div>
  );
}