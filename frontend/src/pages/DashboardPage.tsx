import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';
function formatCurrency(amount: number): string {
  return '₹' + amount.toLocaleString('en-IN');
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
  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading dashboard...</div>;
  }
  if (error) {
    return <div className="error-message">{error}</div>;
  }
  if (!summary) return null;
  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/customers')}>
          <div className="stat-label">Total Customers</div>
          <div className="stat-value">{summary.total_customers}</div>
        </div>
        <div className="stat-card info" onClick={() => navigate('/loan-applications')}>
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{summary.total_applications}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/loan-applications?status=submitted')}>
          <div className="stat-label">Pending Applications</div>
          <div className="stat-value">{summary.pending_applications}</div>
        </div>
        <div className="stat-card success">
          <div className="stat-label">Approved Applications</div>
          <div className="stat-value">{summary.approved_applications}</div>
        </div>
        <div className="stat-card danger">
          <div className="stat-label">Rejected Applications</div>
          <div className="stat-value">{summary.rejected_applications}</div>
        </div>
        <div className="stat-card success">
          <div className="stat-label">Total Disbursed</div>
          <div className="stat-value">{formatCurrency(summary.total_disbursed_amount)}</div>
        </div>
        <div className="stat-card info">
          <div className="stat-label">Upcoming EMIs</div>
          <div className="stat-value">{summary.upcoming_emis_count}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/emi-payments?status=overdue')}>
          <div className="stat-label">Overdue EMIs</div>
          <div className="stat-value">{summary.overdue_emis_count}</div>
        </div>
        <div className="stat-card danger">
          <div className="stat-label">Overdue Amount</div>
          <div className="stat-value">{formatCurrency(summary.overdue_amount)}</div>
        </div>
      </div>
    </div>
  );
}