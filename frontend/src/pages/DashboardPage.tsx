import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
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
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
  };
  if (loading) return <div className="loading"><div className="spinner"></div>Loading dashboard...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-primary" onClick={() => navigate('/loan-applications?create=true')}>
          + New Application
        </button>
      </div>
      <div className="stat-grid">
        <div className="stat-card" onClick={() => navigate('/customers')}>
          <div className="stat-label">Total Customers</div>
          <div className="stat-value">{stats.total_customers}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/customers?kyc_status=verified')}>
          <div className="stat-label">Verified Customers</div>
          <div className="stat-value success">{stats.verified_customers}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/customers?kyc_status=pending')}>
          <div className="stat-label">Pending KYC</div>
          <div className="stat-value warning">{stats.pending_kyc}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/loan-applications')}>
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{stats.total_applications}</div>
        </div>
      </div>
      <div className="stat-grid">
        <div className="stat-card" onClick={() => navigate('/loan-applications?status=submitted')}>
          <div className="stat-label">Pending Review</div>
          <div className="stat-value warning">{stats.applications_by_status.submitted + stats.applications_by_status.under_review}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/loan-applications?status=approved')}>
          <div className="stat-label">Approved</div>
          <div className="stat-value success">{stats.applications_by_status.approved}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/loan-applications?status=disbursed')}>
          <div className="stat-label">Disbursed Amount</div>
          <div className="stat-value">{formatCurrency(stats.total_disbursed_amount)}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/emi-payments?status=overdue')}>
          <div className="stat-label">Overdue EMIs</div>
          <div className="stat-value danger">{stats.total_overdue_emis}</div>
        </div>
      </div>
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-label">Overdue Amount</div>
          <div className="stat-value danger">{formatCurrency(stats.overdue_amount)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending EMIs</div>
          <div className="stat-value">{stats.total_pending_emis}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Personal Loans</div>
          <div className="stat-value">{stats.applications_by_type.personal}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Home Loans</div>
          <div className="stat-value">{stats.applications_by_type.home}</div>
        </div>
      </div>
    </div>
  );
}