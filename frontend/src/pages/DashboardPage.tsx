import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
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
  const formatCurrency = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/claims')}>
          <div className="stat-label">Total Claims</div>
          <div className="stat-value">{stats.total_claims}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/assessments?status=pending_approval')}>
          <div className="stat-label">Pending Assessments</div>
          <div className="stat-value">{stats.pending_assessments}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/settlements?status=pending_approval')}>
          <div className="stat-label">Pending Settlements</div>
          <div className="stat-value">{stats.pending_settlements}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Reserved</div>
          <div className="stat-value">{formatCurrency(stats.total_reserved_amount)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Paid</div>
          <div className="stat-value">{formatCurrency(stats.total_paid_amount)}</div>
        </div>
      </div>
      <div className="card">
        <h3 className="section-title">Claims by Status</h3>
        <div className="stats-grid">
          {Object.entries(stats.claims_by_status).map(([status, count]) => (
            <div key={status} className="stat-card" onClick={() => navigate(`/claims?status=${status}`)}>
              <div className="stat-label" style={{ textTransform: 'capitalize' }}>{status.replace('_', ' ')}</div>
              <div className="stat-value">{count}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}