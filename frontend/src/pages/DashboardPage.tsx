import { useState, useEffect } from 'react';
import { get_dashboard_summary, get_application_trends, get_collection_performance } from '../api-client';
import type { DashboardSummaryResponse, ApplicationTrendsResponse, CollectionPerformanceResponse } from '../types';
export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [trends, setTrends] = useState<ApplicationTrendsResponse | null>(null);
  const [collection, setCollection] = useState<CollectionPerformanceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [s, t, c] = await Promise.all([get_dashboard_summary(), get_application_trends('30d'), get_collection_performance('30d')]);
        setSummary(s); setTrends(t); setCollection(c);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card"><p style={{ color: 'var(--color-danger)' }}>{error}</p></div>;
  if (!summary) return null;
  const formatCurrency = (n: number) => '₹' + n.toLocaleString('en-IN');
  const formatPercent = (n: number) => n.toFixed(1) + '%';
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Dashboard</h1><p className="page-subtitle">Overview of loan management operations</p></div>
      </div>
      <div className="stats-grid">
        <div className="stat-card"><div className="stat-icon blue">📝</div><div className="stat-content"><div className="stat-label">Total Applications</div><div className="stat-value">{summary.total_applications}</div></div></div>
        <div className="stat-card"><div className="stat-icon yellow">⏳</div><div className="stat-content"><div className="stat-label">Pending</div><div className="stat-value">{summary.pending_applications}</div></div></div>
        <div className="stat-card"><div className="stat-icon green">✅</div><div className="stat-content"><div className="stat-label">Approved</div><div className="stat-value">{summary.approved_applications}</div><div className="stat-change positive">Rate: {formatPercent(summary.approval_rate)}</div></div></div>
        <div className="stat-card"><div className="stat-icon red">❌</div><div className="stat-content"><div className="stat-label">Rejected</div><div className="stat-value">{summary.rejected_applications}</div></div></div>
        <div className="stat-card"><div className="stat-icon purple">💸</div><div className="stat-content"><div className="stat-label">Total Disbursed</div><div className="stat-value amount">{formatCurrency(summary.total_disbursed_amount)}</div></div></div>
        <div className="stat-card"><div className="stat-icon cyan">📊</div><div className="stat-content"><div className="stat-label">Outstanding</div><div className="stat-value amount">{formatCurrency(summary.total_outstanding_amount)}</div></div></div>
        <div className="stat-card"><div className="stat-icon green">💳</div><div className="stat-content"><div className="stat-label">Active Loans</div><div className="stat-value">{summary.total_active_loans}</div></div></div>
        <div className="stat-card"><div className="stat-icon blue">👥</div><div className="stat-content"><div className="stat-label">Total Customers</div><div className="stat-value">{summary.total_customers}</div></div></div>
        <div className="stat-card"><div className="stat-icon purple">📈</div><div className="stat-content"><div className="stat-label">Avg Loan Amount</div><div className="stat-value amount">{formatCurrency(summary.average_loan_amount)}</div></div></div>
        <div className="stat-card"><div className="stat-icon red">⚠️</div><div className="stat-content"><div className="stat-label">NPA Rate</div><div className="stat-value">{formatPercent(summary.npa_percentage)}</div></div></div>
        <div className="stat-card"><div className="stat-icon green">💰</div><div className="stat-content"><div className="stat-label">Collection Efficiency</div><div className="stat-value">{formatPercent(summary.collection_efficiency)}</div></div></div>
        <div className="stat-card"><div className="stat-icon yellow">🔄</div><div className="stat-content"><div className="stat-label">Pending Disbursements</div><div className="stat-value">{summary.pending_disbursements}</div></div></div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        <div className="card">
          <div className="card-header"><h3 className="card-title">Application Trends (30 Days)</h3></div>
          {trends && trends.data_points.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {trends.data_points.slice(-7).map(dp => (
                <div key={dp.date} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--color-border)' }}>
                  <span>{new Date(dp.date).toLocaleDateString()}</span>
                  <div style={{ display: 'flex', gap: '16px' }}>
                    <span className="badge badge-info">{dp.total_applications} Total</span>
                    <span className="badge badge-success">{dp.approved} Approved</span>
                    <span className="badge badge-danger">{dp.rejected} Rejected</span>
                  </div>
                </div>
              ))}
            </div>
          ) : <p className="empty-state">No trend data available</p>}
        </div>
        <div className="card">
          <div className="card-header"><h3 className="card-title">Collection Performance</h3></div>
          {collection ? (
            <div>
              <div className="detail-grid" style={{ marginBottom: '20px' }}>
                <div className="detail-item"><div className="detail-label">Total Due</div><div className="detail-value amount">{formatCurrency(collection.total_due)}</div></div>
                <div className="detail-item"><div className="detail-label">Total Collected</div><div className="detail-value amount">{formatCurrency(collection.total_collected)}</div></div>
                <div className="detail-item"><div className="detail-label">Collection Rate</div><div className="detail-value">{formatPercent(collection.collection_rate)}</div></div>
                <div className="detail-item"><div className="detail-label">Overdue Amount</div><div className="detail-value amount" style={{ color: 'var(--color-danger)' }}>{formatCurrency(collection.overdue_amount)}</div></div>
              </div>
              <h4 style={{ fontSize: '14px', marginBottom: '12px', color: 'var(--color-text-secondary)' }}>DPD Buckets</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {collection.dpd_buckets.map(b => (
                  <div key={b.bucket} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--color-bg-tertiary)', borderRadius: 'var(--radius-sm)' }}>
                    <span>{b.bucket}</span>
                    <span>{b.count} loans • {formatCurrency(b.amount)}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : <p className="empty-state">No collection data</p>}
        </div>
      </div>
    </div>
  );
}