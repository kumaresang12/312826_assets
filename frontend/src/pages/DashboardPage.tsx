import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_recent_applications, get_upcoming_payments } from '../api-client';
import type { DashboardStats, LoanApplicationResponse, PaymentResponse } from '../types';
function formatCurrency(n: number): string {
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-US');
}
function getLoanStatusPill(status: string) {
  const map: Record<string, string> = { draft: 'pill-gray', submitted: 'pill-blue', under_review: 'pill-yellow', approved: 'pill-green', rejected: 'pill-red', disbursed: 'pill-purple', closed: 'pill-gray' };
  return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
}
function getPaymentStatusPill(status: string) {
  const map: Record<string, string> = { scheduled: 'pill-blue', processing: 'pill-yellow', completed: 'pill-green', failed: 'pill-red', retry_pending: 'pill-orange' };
  return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
}
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentApps, setRecentApps] = useState<LoanApplicationResponse[]>([]);
  const [upcomingPayments, setUpcomingPayments] = useState<PaymentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [s, r, u] = await Promise.all([
          get_dashboard_stats(),
          get_recent_applications(5),
          get_upcoming_payments(5)
        ]);
        setStats(s);
        setRecentApps(r.items);
        setUpcomingPayments(u.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Borrowers</div>
          <div className="stat-value">{stats.total_borrowers}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Loans</div>
          <div className="stat-value">{stats.active_loans}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending Applications</div>
          <div className="stat-value">{stats.pending_applications}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Overdue Payments</div>
          <div className={`stat-value ${stats.overdue_payments > 0 ? 'danger' : ''}`}>{stats.overdue_payments}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Disbursed</div>
          <div className="stat-value">{formatCurrency(stats.total_disbursed)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Collected</div>
          <div className="stat-value">{formatCurrency(stats.total_collected)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Approval Rate</div>
          <div className="stat-value">{stats.approval_rate.toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Loan Amount</div>
          <div className="stat-value">{formatCurrency(stats.average_loan_amount)}</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 600 }}>Recent Applications</h3>
            <button className="view-link" onClick={() => navigate('/loan-applications')}>View All →</button>
          </div>
          <div className="recent-list">
            {recentApps.length === 0 ? (
              <div className="empty-state" style={{ padding: '24px' }}>No recent applications</div>
            ) : (
              recentApps.map(app => (
                <div key={app.id} className="recent-item" onClick={() => navigate(`/loan-applications/${app.id}`)}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 500 }}>{app.application_number}</div>
                      <div style={{ fontSize: '13px', color: 'var(--gray-500)' }}>{app.borrower_name}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 500 }}>{formatCurrency(app.requested_amount)}</div>
                      <div>{getLoanStatusPill(app.status)}</div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 600 }}>Upcoming Payments</h3>
            <button className="view-link" onClick={() => navigate('/payments')}>View All →</button>
          </div>
          <div className="recent-list">
            {upcomingPayments.length === 0 ? (
              <div className="empty-state" style={{ padding: '24px' }}>No upcoming payments</div>
            ) : (
              upcomingPayments.map(pmt => (
                <div key={pmt.id} className="recent-item" onClick={() => navigate('/payments')}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 500 }}>{pmt.payment_number}</div>
                      <div style={{ fontSize: '13px', color: 'var(--gray-500)' }}>{pmt.borrower_name}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 500 }}>{formatCurrency(pmt.amount)}</div>
                      <div style={{ fontSize: '13px', color: 'var(--gray-500)' }}>Due: {formatDate(pmt.due_date)}</div>
                      <div>{getPaymentStatusPill(pmt.status)}</div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
      <div style={{ marginTop: '24px' }}>
        <div className="card">
          <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px' }}>Loans by Type</h3>
          <div style={{ display: 'flex', gap: '32px' }}>
            <div><span className="pill pill-blue">Personal</span> <strong>{stats.loans_by_type.personal}</strong></div>
            <div><span className="pill pill-green">Home</span> <strong>{stats.loans_by_type.home}</strong></div>
            <div><span className="pill pill-purple">Auto</span> <strong>{stats.loans_by_type.auto}</strong></div>
          </div>
        </div>
      </div>
    </div>
  );
}