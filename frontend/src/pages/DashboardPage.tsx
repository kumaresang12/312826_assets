import { useState, useEffect } from 'react';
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
  const formatCurrency = (amount: number) => `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/customers')}>
          <div className="stat-label">Total Customers</div>
          <div className="stat-value">{stats.total_customers}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/loan-applications')}>
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{stats.total_applications}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/loan-applications?status=submitted')}>
          <div className="stat-label">Pending Applications</div>
          <div className="stat-value warning">{stats.pending_applications}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/loan-applications?status=approved')}>
          <div className="stat-label">Approved Applications</div>
          <div className="stat-value">{stats.approved_applications}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/loan-applications?status=rejected')}>
          <div className="stat-label">Rejected Applications</div>
          <div className="stat-value danger">{stats.rejected_applications}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Disbursed</div>
          <div className="stat-value currency">{formatCurrency(stats.total_disbursed_amount)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Outstanding Amount</div>
          <div className="stat-value currency">{formatCurrency(stats.total_outstanding_amount)}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/repayments?status=overdue')}>
          <div className="stat-label">Overdue Repayments</div>
          <div className="stat-value danger">{stats.overdue_repayments}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/repayments')}>
          <div className="stat-label">Upcoming This Week</div>
          <div className="stat-value">{stats.upcoming_repayments_this_week}</div>
        </div>
      </div>
    </div>
  );
}