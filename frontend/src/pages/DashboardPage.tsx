import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';
function formatCurrency(n: number): string {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
}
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
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="card-grid">
        <div className="card stat-card" onClick={() => navigate('/customers')}>
          <div className="stat-label">Total Customers</div>
          <div className="stat-value">{summary.total_customers}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/loans')}>
          <div className="stat-label">Total Loans</div>
          <div className="stat-value">{summary.total_loans}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/loans?status=under_review')}>
          <div className="stat-label">Pending Approvals</div>
          <div className="stat-value warning">{summary.pending_approvals}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/loans?status=npa')}>
          <div className="stat-label">NPA Loans</div>
          <div className="stat-value danger">{summary.npa_count}</div>
        </div>
      </div>
      <div className="card-grid">
        <div className="card">
          <div className="stat-label">Total Disbursed</div>
          <div className="stat-value success">{formatCurrency(summary.total_disbursed_amount)}</div>
        </div>
        <div className="card">
          <div className="stat-label">Outstanding Balance</div>
          <div className="stat-value">{formatCurrency(summary.total_outstanding_balance)}</div>
        </div>
        <div className="card">
          <div className="stat-label">NPA Amount</div>
          <div className="stat-value danger">{formatCurrency(summary.npa_amount)}</div>
        </div>
        <div className="card">
          <div className="stat-label">Recent Payments</div>
          <div className="stat-value">{summary.recent_payments_count} ({formatCurrency(summary.recent_payments_amount)})</div>
        </div>
      </div>
      <div className="card-grid" style={{ marginTop: '1rem' }}>
        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem', fontWeight: 600 }}>Loans by Status</h3>
          {Object.entries(summary.loans_by_status).map(([status, count]) => (
            <div key={status} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--gray-100)' }}>
              <span className={`pill pill-${status}`}>{status.replace('_', ' ')}</span>
              <span style={{ fontWeight: 500 }}>{count}</span>
            </div>
          ))}
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem', fontWeight: 600 }}>Loans by Type</h3>
          {Object.entries(summary.loans_by_type).map(([type, count]) => (
            <div key={type} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--gray-100)' }}>
              <span className={`pill pill-${type}`}>{type}</span>
              <span style={{ fontWeight: 500 }}>{count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}