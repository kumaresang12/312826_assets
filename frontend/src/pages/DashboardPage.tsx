import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
const formatCurrency = (n: number) => '₹' + n.toLocaleString('en-IN');
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadStats = async () => {
    setLoading(true);
    try {
      const data = await get_dashboard_stats();
      setStats(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadStats(); }, []);
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
          Refresh
        </button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/customers')}>
          <div className="stat-card-header">
            <div>
              <div className="stat-label">Total Customers</div>
              <div className="stat-value">{stats.total_customers.toLocaleString()}</div>
            </div>
            <div className="stat-icon blue"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg></div>
          </div>
        </div>
        <div className="stat-card" onClick={() => navigate('/loan-applications')}>
          <div className="stat-card-header">
            <div>
              <div className="stat-label">Total Applications</div>
              <div className="stat-value">{stats.total_applications.toLocaleString()}</div>
            </div>
            <div className="stat-icon blue"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg></div>
          </div>
        </div>
        <div className="stat-card" onClick={() => navigate('/loan-applications?status=submitted')}>
          <div className="stat-card-header">
            <div>
              <div className="stat-label">Pending Applications</div>
              <div className="stat-value">{stats.pending_applications.toLocaleString()}</div>
            </div>
            <div className="stat-icon yellow"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></div>
          </div>
        </div>
        <div className="stat-card" onClick={() => navigate('/loan-applications?status=approved')}>
          <div className="stat-card-header">
            <div>
              <div className="stat-label">Approved Applications</div>
              <div className="stat-value">{stats.approved_applications.toLocaleString()}</div>
            </div>
            <div className="stat-icon green"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg></div>
          </div>
        </div>
        <div className="stat-card" onClick={() => navigate('/repayments?status=overdue')}>
          <div className="stat-card-header">
            <div>
              <div className="stat-label">Overdue Repayments</div>
              <div className="stat-value">{stats.overdue_repayments.toLocaleString()}</div>
            </div>
            <div className="stat-icon red"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg></div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <div>
              <div className="stat-label">Total Disbursed</div>
              <div className="stat-value">{formatCurrency(stats.total_disbursed_amount)}</div>
            </div>
            <div className="stat-icon green"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg></div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <div>
              <div className="stat-label">Total Outstanding</div>
              <div className="stat-value">{formatCurrency(stats.total_outstanding_amount)}</div>
            </div>
            <div className="stat-icon yellow"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg></div>
          </div>
        </div>
        <div className="stat-card" onClick={() => navigate('/loan-applications?status=rejected')}>
          <div className="stat-card-header">
            <div>
              <div className="stat-label">Rejected Applications</div>
              <div className="stat-value">{stats.rejected_applications.toLocaleString()}</div>
            </div>
            <div className="stat-icon red"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg></div>
          </div>
        </div>
      </div>
      <div className="card">
        <h3 className="section-title" style={{ marginTop: 0 }}>Applications by Type</h3>
        <div className="stats-grid">
          <div className="stat-card" onClick={() => navigate('/loan-applications?loan_type=personal')}>
            <div className="stat-label">Personal Loans</div>
            <div className="stat-value">{stats.applications_by_type.personal}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/loan-applications?loan_type=home')}>
            <div className="stat-label">Home Loans</div>
            <div className="stat-value">{stats.applications_by_type.home}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/loan-applications?loan_type=auto')}>
            <div className="stat-label">Auto Loans</div>
            <div className="stat-value">{stats.applications_by_type.auto}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/loan-applications?loan_type=sme')}>
            <div className="stat-label">SME Loans</div>
            <div className="stat-value">{stats.applications_by_type.sme}</div>
          </div>
        </div>
      </div>
    </div>
  );
}