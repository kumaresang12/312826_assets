import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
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
  const formatCurrency = (val: number) => '$' + val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const formatPercent = (val: number) => val.toFixed(1) + '%';
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><div className="empty-state-title">Error: {error}</div></div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-primary" onClick={() => navigate('/applications', { state: { openCreate: true } })}>+ New Application</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{stats.total_applications}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/applications?status=under_review')}>
          <div className="stat-label">Pending Review</div>
          <div className="stat-value warning">{stats.pending_review}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/applications?status=approved')}>
          <div className="stat-label">Approved This Month</div>
          <div className="stat-value success">{stats.approved_this_month}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Declined This Month</div>
          <div className="stat-value">{stats.declined_this_month}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Disbursed</div>
          <div className="stat-value success">{formatCurrency(stats.total_disbursed_amount)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Average Loan</div>
          <div className="stat-value">{formatCurrency(stats.average_loan_amount)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Approval Rate</div>
          <div className="stat-value">{formatPercent(stats.approval_rate)}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/disbursements?status=pending')}>
          <div className="stat-label">Pending Disbursements</div>
          <div className="stat-value warning">{stats.pending_disbursements}</div>
        </div>
      </div>
    </div>
  );
}