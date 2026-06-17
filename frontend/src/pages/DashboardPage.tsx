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
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  const formatCurrency = (val: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/borrowers')}>
          <div className="stat-label">Total Borrowers</div>
          <div className="stat-value">{stats.total_borrowers}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{stats.total_applications}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/applications?status=submitted')}>
          <div className="stat-label">Pending Applications</div>
          <div className="stat-value">{stats.pending_applications}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/applications?status=approved')}>
          <div className="stat-label">Approved Applications</div>
          <div className="stat-value">{stats.approved_applications}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Rejected Applications</div>
          <div className="stat-value">{stats.rejected_applications}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/payments?status=failed')}>
          <div className="stat-label">Overdue Payments</div>
          <div className="stat-value">{stats.overdue_payments_count}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Payments Due This Week</div>
          <div className="stat-value">{stats.payments_due_this_week}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Disbursed</div>
          <div className="stat-value">{formatCurrency(stats.total_disbursed_amount)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Outstanding</div>
          <div className="stat-value">{formatCurrency(stats.total_outstanding_amount)}</div>
        </div>
      </div>
      <div className="card">
        <div className="card-header"><span className="card-title">Applications by Type</span></div>
        <div className="card-body">
          <div className="stats-grid">
            <div className="stat-card" onClick={() => navigate('/applications?loan_type=personal')}>
              <div className="stat-label">Personal Loans</div>
              <div className="stat-value">{stats.applications_by_type.personal}</div>
            </div>
            <div className="stat-card" onClick={() => navigate('/applications?loan_type=home')}>
              <div className="stat-label">Home Loans</div>
              <div className="stat-value">{stats.applications_by_type.home}</div>
            </div>
            <div className="stat-card" onClick={() => navigate('/applications?loan_type=auto')}>
              <div className="stat-label">Auto Loans</div>
              <div className="stat-value">{stats.applications_by_type.auto}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}