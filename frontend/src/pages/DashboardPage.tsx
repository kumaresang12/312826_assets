import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary, get_claims_by_status, get_denial_trends } from '../api-client';
import type { DashboardSummary, ClaimsByStatusItem, DenialTrendItem, DashboardPeriod } from '../types';
import { DASHBOARD_PERIOD_OPTIONS } from '../types';
const formatCurrency = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
const formatPercent = (n: number) => `${n.toFixed(1)}%`;
export default function DashboardPage() {
  const navigate = useNavigate();
  const [period, setPeriod] = useState<DashboardPeriod>('month');
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [claimsByStatus, setClaimsByStatus] = useState<ClaimsByStatusItem[]>([]);
  const [denialTrends, setDenialTrends] = useState<DenialTrendItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [s, c, d] = await Promise.all([
        get_dashboard_summary(period),
        get_claims_by_status(period),
        get_denial_trends(period)
      ]);
      setSummary(s);
      setClaimsByStatus(c);
      setDenialTrends(d);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [period]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 5000); return () => clearTimeout(t); } }, [toast]);
  const getStatusPillClass = (status: string) => {
    const map: Record<string, string> = {
      draft: 'pill-gray', submitted: 'pill-blue', accepted: 'pill-cyan',
      rejected: 'pill-danger', paid: 'pill-success', denied: 'pill-danger', appealed: 'pill-orange'
    };
    return map[status] || 'pill-gray';
  };
  return (
    <div>
      {toast && <div className="toast-container"><div className={`toast toast-${toast.type}`}>{toast.message}</div></div>}
      <div className="page-header">
        <h2 className="page-title">Billing Overview</h2>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <select className="select" value={period} onChange={e => setPeriod(e.target.value as DashboardPeriod)}>
            {DASHBOARD_PERIOD_OPTIONS.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
          </select>
          <button className="btn btn-secondary" onClick={loadData} disabled={loading}>
            {loading ? <span className="loading-spinner" /> : '🔄'} Refresh
          </button>
        </div>
      </div>
      {loading && !summary ? (
        <div className="stat-grid">
          {[...Array(6)].map((_, i) => <div key={i} className="stat-card"><div className="skeleton" style={{ height: '80px' }} /></div>)}
        </div>
      ) : summary && (
        <>
          <div className="stat-grid">
            <div className="stat-card" onClick={() => navigate('/claims')}>
              <div className="stat-label">Total Claims</div>
              <div className="stat-value">{summary.total_claims.toLocaleString()}</div>
              <div className="stat-change">{summary.claims_submitted} submitted this period</div>
            </div>
            <div className="stat-card" onClick={() => navigate('/claims?status=paid')}>
              <div className="stat-label">Claims Paid</div>
              <div className="stat-value" style={{ color: 'var(--color-success)' }}>{summary.claims_paid.toLocaleString()}</div>
              <div className="stat-change positive">Collection Rate: {formatPercent(summary.collection_rate_percentage)}</div>
            </div>
            <div className="stat-card" onClick={() => navigate('/denials')}>
              <div className="stat-label">Claims Denied</div>
              <div className="stat-value" style={{ color: 'var(--color-danger)' }}>{summary.claims_denied.toLocaleString()}</div>
              <div className="stat-change negative">Denial Rate: {formatPercent(summary.denial_rate_percentage)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Total Billed</div>
              <div className="stat-value">{formatCurrency(summary.total_billed_amount)}</div>
              <div className="stat-change">Outstanding: {formatCurrency(summary.total_outstanding_amount)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Total Collected</div>
              <div className="stat-value" style={{ color: 'var(--color-success)' }}>{formatCurrency(summary.total_collected_amount)}</div>
              <div className="stat-change">Avg Days to Payment: {summary.average_days_to_payment.toFixed(1)}</div>
            </div>
            <div className="stat-card" onClick={() => navigate('/denials?status=open')}>
              <div className="stat-label">Pending Appeals</div>
              <div className="stat-value" style={{ color: 'var(--color-orange)' }}>{summary.pending_appeals}</div>
              <div className="stat-change warning-text">{summary.appeals_due_this_week} due this week</div>
            </div>
          </div>
          <div className="dashboard-charts">
            <div className="chart-card">
              <div className="chart-title">Claims by Status</div>
              {claimsByStatus.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {claimsByStatus.map((item, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px', background: 'var(--color-bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <span className={`pill ${getStatusPillClass(item.status)}`}>{item.status}</span>
                        <span style={{ fontWeight: 600 }}>{item.count} claims</span>
                      </div>
                      <span className="amount">{formatCurrency(item.total_amount)}</span>
                    </div>
                  ))}
                </div>
              ) : <div className="chart-placeholder">No data available</div>}
            </div>
            <div className="chart-card">
              <div className="chart-title">Denial Trends</div>
              {denialTrends.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {denialTrends.slice(0, 7).map((item, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px', background: 'var(--color-bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
                      <div>
                        <div style={{ fontWeight: 500 }}>{new Date(item.date).toLocaleDateString()}</div>
                        {item.category && <span className="pill pill-gray" style={{ marginTop: '4px' }}>{item.category}</span>}
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontWeight: 600, color: 'var(--color-danger)' }}>{item.denial_count} denials</div>
                        <div className="amount amount-negative">{formatCurrency(item.denial_amount)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : <div className="chart-placeholder">No data available</div>}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '16px' }}>
            <button className="btn btn-primary" onClick={() => navigate('/claims')}>View All Claims</button>
            <button className="btn btn-secondary" onClick={() => navigate('/denials')}>View All Denials</button>
            <button className="btn btn-secondary" onClick={() => navigate('/patients')}>
              {summary.patients_pending_verification} Patients Pending Verification
            </button>
          </div>
        </>
      )}
    </div>
  );
}