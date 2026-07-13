import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_dashboard_stats } from '../api-client'
import type { DashboardStats } from '../types'

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const navigate = useNavigate();

  const loadStats = async () => {
    setLoading(true);
    try {
      const data = await get_dashboard_stats();
      setStats(data);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  const handleRefresh = () => {
    loadStats();
  };

  const handleStatClick = (type: string, value?: string) => {
    if (type === 'overdue') {
      navigate('/payments?status=overdue');
    } else {
      navigate(`/loans?status=${value}`);
    }
  };

  if (loading) {
    return (
      <div className="page">
        <div className="loading">
          <div className="spinner"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={handleRefresh}>
          Refresh
        </button>
      </div>

      {stats && (
        <div className="stats-grid">
          <div className="card stat-card" onClick={() => handleStatClick('total')}>
            <div className="stat-value">{stats.total_loans}</div>
            <div className="stat-label">Total Loans</div>
          </div>
          <div className="card stat-card" onClick={() => handleStatClick('status', 'under_review')}>
            <div className="stat-value">{stats.pending_reviews}</div>
            <div className="stat-label">Pending Reviews</div>
          </div>
          <div className="card stat-card" onClick={() => handleStatClick('status', 'approved')}>
            <div className="stat-value">{stats.approved_today}</div>
            <div className="stat-label">Approved Today</div>
          </div>
          <div className="card stat-card">
            <div className="stat-value">${stats.total_disbursed.toLocaleString()}</div>
            <div className="stat-label">Total Disbursed</div>
          </div>
          <div className="card stat-card" onClick={() => handleStatClick('overdue')}>
            <div className="stat-value">{stats.overdue_payments}</div>
            <div className="stat-label">Overdue Payments</div>
          </div>
          <div className="card stat-card">
            <div className="stat-value">${stats.collections_due.toLocaleString()}</div>
            <div className="stat-label">Collections Due</div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}