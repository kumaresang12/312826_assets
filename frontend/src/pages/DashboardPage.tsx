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

  const formatCurrency = (amount: number) => `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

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
        <div className="stat-card" onClick={() => navigate('/claims?status=submitted')}>
          <div className="stat-label">Pending Claims</div>
          <div className="stat-value">{stats.pending_claims}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/claims?status=approved')}>
          <div className="stat-label">Approved Claims</div>
          <div className="stat-value">{stats.approved_claims}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/settlements')}>
          <div className="stat-label">Total Settlements</div>
          <div className="stat-value">{stats.total_settlements}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/settlements?status=pending')}>
          <div className="stat-label">Pending Settlements</div>
          <div className="stat-value">{stats.pending_settlements}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Paid Amount</div>
          <div className="stat-value currency">{formatCurrency(stats.total_paid_amount)}</div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '20px' }}>
        <h3 style={{ marginBottom: '16px' }}>Claims by Type</h3>
        <div className="breakdown-grid">
          {stats.claims_by_type.map(item => (
            <div key={item.claim_type} className="breakdown-item" onClick={() => navigate(`/claims?claim_type=${item.claim_type}`)} style={{ cursor: 'pointer' }}>
              <div className="breakdown-label">{item.claim_type}</div>
              <div className="breakdown-value">{item.count}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="card">
        <h3 style={{ marginBottom: '16px' }}>Claims by Status</h3>
        <div className="breakdown-grid">
          {stats.claims_by_status.map(item => (
            <div key={item.status} className="breakdown-item" onClick={() => navigate(`/claims?status=${item.status}`)} style={{ cursor: 'pointer' }}>
              <div className="breakdown-label">{item.status.replace('_', ' ')}</div>
              <div className="breakdown-value">{item.count}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}